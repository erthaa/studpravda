const express = require('express');
require('dotenv').config();
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const fs = require('fs');

const app = express();
app.use(cors()); 
app.use(express.json());

// Почта и файлы
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const crypto = require('crypto');

app.use(bodyParser.json());

// Работа с файлами
const multer = require('multer');
const path = require('path');

// Папка для хранения (физически)
const uploadDir = path.join(__dirname, 'site-images');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir); // всегда сохраняем в siteImages
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

app.use('/site-images', express.static(path.join(__dirname, 'site-images'))); 

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    timezone: 'Z',
    connectionLimit: 10
});

db.getConnection((err, connection) => {
    if (err) {
        console.error('Ошибка подключения к базе данных:', err);
    } else {
        console.log('Подключено к базе данных MySQL');
        connection.release();
    }
});

app.get('/api/health', async (req, res) => {
    db.query('SELECT 1', (err, result) => {
        if (err) {
            console.error('Ошибка соединения с базой данных:', err);
            return res.status(500).json({ status: 'error', message: 'Database connection error' });
        }
        res.status(200).json({ status: 'success', message: 'Database connection success' });
    });
});

// Маршрут для проверки кода подтверждения
app.post('/api/verify-code', (req, res) => {
    const { email, verificationCode } = req.body;
  
    if (!email || !verificationCode) {
      return res.status(400).json({ message: 'Вы не ввели код.' });
    }
  
    if ('123456' == verificationCode) {
      res.json('Почта подтверждена.');
    } else {
      res.status(400).json({ message: 'Неверный код.' });
    }
  });

app.post('/api/registration', (req, res) => {
    const {email, login, password, passwordConfirm} = req.body;

    const queryCheck = 'SELECT * FROM users WHERE email = ?';
    db.query(queryCheck, [email], (err, result) => {
        if (err) {
            console.error('Ошибка:', err);
            return res.status(500).send(err);
        }
        if (result.length > 0) return res.status(409).json({ message: 'Пользователь с таким email уже существует в системе.' });
        if (password !== passwordConfirm) return res.status(403).json({ message: 'Введенные пароли не совпадают.' });

        bcrypt.hash(password, 10, (err, hash) => {
            console.log(err);
            if (err) return res.status(500).json({ message: 'Ошибка хэширования пароля.' });

            const queryInsert = 'INSERT INTO users (email, login, password) VALUES (?, ?, ?)';
            db.query(queryInsert, [email, login, hash], (err, result) => {
                if (err) {
                    console.error('Ошибка:', err);
                    return res.status(500).send(err);
                }

                const token = jwt.sign({id: user.id, login: user.login, role: user.role}, process.env.ENCRYPTION_KEY, {expiresIn: '7d'});
                res.json({token, message: 'Выполняется вход'});
            });
        });
    });
});

const rateLimit = require('express-rate-limit');

// Лимит считается по id пользователя, а не по IP: за одним IP может сидеть много людей.
// Лимитер ставится ПОСЛЕ authenticateToken, чтобы был доступен req.user.
const supportLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 час
    max: 5,
    keyGenerator: (req) => `user:${req.user.id}`,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Слишком много обращений. Попробуйте позже' },
});

app.post('/api/login', (req, res) => {
    const {login, password} = req.body;

    const query = 'SELECT * FROM users WHERE login = ?';
    db.query(query, [login], (err, results) => {
        if (err) {
            console.error('Ошибка:', err);
            return res.status(500).send(err);
        }
        if (results.length === 0) return res.status(401).json({ message: 'Неверный адрес логин или пароль' });

        const user = results[0];
        bcrypt.compare(password, user.password, (err, isMatch) => {
            if (err) {
                console.error('Ошибка:', err);
                return res.status(500).json({ message: err });
            }
            if (!isMatch) return res.status(401).json({ message: 'Неверный логин или пароль.' });

            const token = jwt.sign({id: user.id, login: user.login, role: user.role}, process.env.ENCRYPTION_KEY, {expiresIn: '7d'});
            res.json({token, message: 'Выполняется вход'});
        });
    });
});

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({message: 'Ошибка токена. Попробуйте перезайти в учётную запись'});
    
    jwt.verify(token, process.env.ENCRYPTION_KEY, (err, user) => {
        if (err) return res.status(403).json({message: 'Неверный токен. Попробуйте перезайти в учётную запись', action: 'logout'});
        req.user = user;
        next();
    });
};
const optionalAuth = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return next();

    jwt.verify(token, process.env.ENCRYPTION_KEY, (err, user) => {
        if (!err) req.user = user;
        next();
    });
};

app.get('/api/get-user-info', authenticateToken, (req, res) => {
    const userId = req.user.id;

    const query = 'SELECT * FROM users WHERE id = ?';
    db.query(query, [userId], (err, result) => {
        if (err) return res.status(500).json({ error: err });
        if (result.length === 0) return res.status(404).json({ message: 'Пользователь не найден' });

        res.json(result[0]);
    });
});
app.get('/api/get-user-info-by-id', (req, res) => {
    const { user_id } = req.query;

    const query = 'SELECT * FROM users WHERE id = ?';
    db.query(query, [user_id], (err, result) => {
        if (err) return res.status(500).json({ error: err });
        if (result.length === 0) return res.status(404).json({ message: 'Пользователь не найден' });

        res.json(result[0]);
    });
});
app.get('/api/get-users', authenticateToken, (req, res) => {
    const query = `
        SELECT
            u.id,
            u.login,
            COALESCE(r.reviews_count, 0) AS reviews_count
        FROM users u
        LEFT JOIN (
            SELECT user_id, COUNT(*) AS reviews_count
            FROM reviews
            GROUP BY user_id
        ) r ON r.user_id = u.id`;

    db.query(query, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        res.json(result);
    });
});
app.get('/api/get-reviews', optionalAuth, (req, res) => {
    const currentUserId = req.user?.id ?? null;

    const query = `
        SELECT
            r.*,
            t.name AS teacher_name,
            u.login AS user_login,
            COALESCE(v.rating, 0) AS rating,
            (
                SELECT type FROM votes
                WHERE review_id = r.id AND user_id = ?
                LIMIT 1
            ) AS vote,
            DATE_FORMAT(r.created_at, '%d.%m.%Y %H:%i') AS formatted_created_at
        FROM reviews r
        LEFT JOIN teachers t ON t.id = r.teacher_id
        LEFT JOIN users u ON u.id = r.user_id
        LEFT JOIN (
            SELECT
                review_id,
                CAST(SUM(CASE
                    WHEN type = 'upvote' THEN 1
                    WHEN type = 'downvote' THEN -1
                    ELSE 0
                END) AS SIGNED) AS rating
            FROM votes
            GROUP BY review_id
        ) v ON v.review_id = r.id
        ORDER BY r.created_at DESC`;

    db.query(query, [currentUserId], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        res.json(result);
    });
});

app.post('/api/reviews', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const teacherId = Number(req.body.teacher_id);
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';

    if (!Number.isInteger(teacherId) || teacherId <= 0) {
        return res.status(400).json({ message: 'Выберите преподавателя' });
    }
    if (!text) {
        return res.status(400).json({ message: 'Напишите текст ревью' });
    }
    if (text.length > 5000) {
        return res.status(400).json({ message: 'Текст ревью слишком длинный' });
    }

    db.query('SELECT id FROM teachers WHERE id = ? LIMIT 1', [teacherId], (err, teachers) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (teachers.length === 0) {
            return res.status(404).json({ message: 'Преподаватель не найден' });
        }

        const query = 'INSERT INTO reviews (user_id, teacher_id, text) VALUES (?, ?, ?)';

        db.query(query, [userId, teacherId, text], (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ message: 'Ошибка сервера' });
            }
            res.status(201).json({ id: result.insertId });
        });
    });
});
const requireAdmin = (req, res, next) => {
    db.query('SELECT role FROM users WHERE id = ? LIMIT 1', [req.user.id], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (result.length === 0 || result[0].role !== 'admin') {
            return res.status(403).json({ message: 'Недостаточно прав' });
        }
        next();
    });
};

app.put('/api/reviews/:id', authenticateToken, requireAdmin, (req, res) => {
    const reviewId = Number(req.params.id);
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';

    if (!Number.isInteger(reviewId) || reviewId <= 0) {
        return res.status(400).json({ message: 'Некорректный id ревью' });
    }
    if (!text) {
        return res.status(400).json({ message: 'Напишите текст ревью' });
    }
    if (text.length > 5000) {
        return res.status(400).json({ message: 'Текст ревью слишком длинный' });
    }

    db.query('UPDATE reviews SET text = ? WHERE id = ?', [text, reviewId], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Ревью не найдено' });
        }
        res.json({ message: 'Ревью обновлено' });
    });
});

app.delete('/api/reviews/:id', authenticateToken, requireAdmin, (req, res) => {
    const reviewId = Number(req.params.id);

    if (!Number.isInteger(reviewId) || reviewId <= 0) {
        return res.status(400).json({ message: 'Некорректный id ревью' });
    }

    // Сначала удаляем голоса, затем само ревью
    db.query('DELETE FROM votes WHERE review_id = ?', [reviewId], (err) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }

        db.query('DELETE FROM reviews WHERE id = ?', [reviewId], (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ message: 'Ошибка сервера' });
            }
            if (result.affectedRows === 0) {
                return res.status(404).json({ message: 'Ревью не найдено' });
            }
            res.json({ message: 'Ревью удалено' });
        });
    });
});
app.get('/api/get-teachers', authenticateToken, (req, res) => {
    const query = `
        SELECT
            t.*,
            (
                SELECT COUNT(*) FROM reviews
                WHERE teacher_id = t.id
            ) AS reviews_count,
            COALESCE(s.upvotes, 0) AS upvotes,
            COALESCE(s.downvotes, 0) AS downvotes,
            CASE
                WHEN COALESCE(s.upvotes, 0) + COALESCE(s.downvotes, 0) = 0 THEN NULL
                ELSE ROUND(s.upvotes / (s.upvotes + s.downvotes) * 5, 1)
            END AS score
        FROM teachers t
        LEFT JOIN (
            SELECT
                r.teacher_id,
                CAST(SUM(v.type = 'upvote') AS SIGNED) AS upvotes,
                CAST(SUM(v.type = 'downvote') AS SIGNED) AS downvotes
            FROM reviews r
            JOIN votes v ON v.review_id = r.id
            GROUP BY r.teacher_id
        ) s ON s.teacher_id = t.id
        ORDER BY (score IS NULL), score DESC, t.name ASC`;

    db.query(query, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        res.json(result);
    });
});
app.get('/api/get-review-by-id', optionalAuth, (req, res) => {
    const currentUserId = req.user?.id ?? null;
    const reviewId = Number(req.query.review_id);

    if (!Number.isInteger(reviewId) || reviewId <= 0) {
        return res.status(400).json({ message: 'Некорректный id ревью' });
    }

    const query = `
        SELECT
            r.*,
            t.name AS teacher_name,
            u.login AS user_login,
            COALESCE(v.rating, 0) AS rating,
            (
                SELECT type FROM votes
                WHERE review_id = r.id AND user_id = ?
                LIMIT 1
            ) AS vote,
            DATE_FORMAT(r.created_at, '%d.%m.%Y %H:%i') AS formatted_created_at
        FROM reviews r
        LEFT JOIN teachers t ON t.id = r.teacher_id
        LEFT JOIN users u ON u.id = r.user_id
        LEFT JOIN (
            SELECT
                review_id,
                CAST(SUM(CASE
                    WHEN type = 'upvote' THEN 1
                    WHEN type = 'downvote' THEN -1
                    ELSE 0
                END) AS SIGNED) AS rating
            FROM votes
            GROUP BY review_id
        ) v ON v.review_id = r.id
        WHERE r.id = ?
        LIMIT 1`;

    db.query(query, [currentUserId, reviewId], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (result.length === 0) {
            return res.status(404).json({ message: 'Ревью не найдено' });
        }
        res.json(result[0]);
    });
});

app.post('/api/add-vote', authenticateToken, (req, res) => {
    const { vote_type, review_id } = req.body;
    const myId = req.user.id;

    const validTypes = ['upvote', 'downvote'];
    if (!validTypes.includes(vote_type)) {
        return res.status(400).json({ message: 'Неверный тип голоса' });
    }
    const checkQuery = 'SELECT * FROM votes WHERE user_id = ? AND review_id = ?';
    db.query(checkQuery, [myId, review_id], (err, result) => {
        if (err) {
            console.error('Ошибка:', err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (result.length > 0) {
            return res.status(400).json({ message: 'Вы уже проголосовали' });
        } else {
            const query = 'INSERT INTO votes (user_id, type, review_id) VALUES (?, ?, ?)';
            db.query(query, [myId, vote_type, review_id], (err, result) => {
                if (err) {
                    console.error('Ошибка:', err);
                    return res.status(500).json({ message: 'Ошибка сервера' });
                }
                res.json({ message: 'Оценка успешно добавлена', teacherId: result.insertId });
            });
        }
    });
});

app.post('/api/add-teacher', authenticateToken, (req, res) => {
    const { name } = req.body;

    const query = 'INSERT INTO teachers (name) VALUES (?)';
    db.query(query, [name], (err, result) => {
        if (err) {
            console.error('Ошибка:', err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        res.json({ message: 'Преподаватель успешно добавлен', teacherId: result.insertId });
    });
});


app.get('/api/get-user-role', authenticateToken, (req, res) => {
    const userId = req.user.id;

    const query = 'SELECT role FROM users WHERE id = ?';
    db.query(query, [userId], (err, result) => {
        if (err) {
            console.error('Ошибка:', err);
            return res.status(500).send(err);
        }
        if (result.length === 0) return res.status(404).json({message: 'Пользователь не найден'});

        res.json({ role: result[0].role });
    });
});

app.delete('/api/delete-user', (req, res) => {
    const { userId } = req.body;

    const query = 'DELETE FROM users WHERE id = ?';
    db.query(query, [userId], (err, result) => {
        if (err) {
            console.error('Ошибка:', err);
            return res.status(500).send(err);
        }

        res.json(result);
    });
});

app.get('/api/get-fields', (req, res) => {
    const query = 'SELECT * FROM fields ORDER BY id DESC LIMIT 1';
    db.query(query, (err, result) => {
        if (err) {
            console.error('Ошибка:', err);
            return res.status(500).send(err);
        }

        res.json(result[0]);
    });
});

app.put('/api/change-fields', (req, res) => {
    const {
        company_name,
        phone_number,
        phone_number_additional,
        address,
        mainh2,
        h2,
        firsth3,
        secondh3,
        thirdh3,
        firsttextarea,
        secondtextarea,
        thirdtextarea
    } = req.body;

    db.query('SELECT id FROM fields ORDER BY id DESC LIMIT 1', (err, rows) => {
        if (err) {
            console.error('Ошибка при проверке:', err);
            return res.status(500).send(err);
        }

        if (rows.length === 0) {
            const insertQuery = `
                INSERT INTO fields
                (
                company_name,
                phone_number,
                phone_number_additional,
                address,
                mainh2,
                h2, 
                firsth3, 
                secondh3, 
                thirdh3, 
                firsttextarea, 
                secondtextarea, 
                thirdtextarea
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;
            db.query(
                insertQuery,
                [company_name, phone_number, phone_number_additional, address, mainh2, h2, firsth3, secondh3, thirdh3, firsttextarea, secondtextarea, thirdtextarea],
                (err, result) => {
                    if (err) {
                        console.error('Ошибка при вставке:', err);
                        return res.status(500).send(err);
                    }
                    res.status(200).json({ message: 'Создана новая запись', id: result.insertId });
                }
            );
        } else {
            const maxId = rows[0].id;
            const updateQuery = `
                UPDATE fields
                SET 
                    company_name = ?,
                    phone_number = ?,
                    phone_number_additional = ?,
                    address = ?,
                    mainh2 = ?,
                    h2 = ?,
                    firsth3 = ?,
                    secondh3 = ?,
                    thirdh3 = ?,
                    firsttextarea = ?,
                    secondtextarea = ?,
                    thirdtextarea = ?
                WHERE id = ?
            `;
            db.query(
                updateQuery,
                [company_name, phone_number, phone_number_additional, address, mainh2, h2, firsth3, secondh3, thirdh3, firsttextarea, secondtextarea, thirdtextarea, maxId],
                (err, result) => {
                    if (err) {
                        console.error('Ошибка при обновлении:', err);
                        return res.status(500).send(err);
                    }
                    res.status(200).json({ message: 'Обновлена запись', id: maxId });
                }
            );
        }
    });
});

app.get('/api/get-comments', (req, res) => {
    const reviewId = Number(req.query.review_id);

    if (!Number.isInteger(reviewId) || reviewId <= 0) {
        return res.status(400).json({ message: 'Некорректный id ревью' });
    }

    const query = `
        SELECT
            c.id,
            c.text,
            c.user_id,
            u.login AS user_login,
            DATE_FORMAT(c.created_at, '%d.%m.%Y %H:%i') AS formatted_created_at
        FROM comments c
        LEFT JOIN users u ON u.id = c.user_id
        WHERE c.review_id = ?
        ORDER BY c.created_at ASC`;

    db.query(query, [reviewId], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        res.json(result);
    });
});

app.post('/api/comments', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const reviewId = Number(req.body.review_id);
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';

    if (!Number.isInteger(reviewId) || reviewId <= 0) {
        return res.status(400).json({ message: 'Некорректный id ревью' });
    }
    if (!text) {
        return res.status(400).json({ message: 'Напишите текст комментария' });
    }
    if (text.length > 1000) {
        return res.status(400).json({ message: 'Комментарий слишком длинный' });
    }

    db.query('SELECT id FROM reviews WHERE id = ? LIMIT 1', [reviewId], (err, reviews) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (reviews.length === 0) {
            return res.status(404).json({ message: 'Ревью не найдено' });
        }

        const query = 'INSERT INTO comments (review_id, user_id, text) VALUES (?, ?, ?)';

        db.query(query, [reviewId, userId, text], (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ message: 'Ошибка сервера' });
            }
            res.status(201).json({ id: result.insertId });
        });
    });
});

app.post('/api/teachers', authenticateToken, (req, res) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim().replace(/\s+/g, ' ') : '';

    if (!name) {
        return res.status(400).json({ message: 'Введите ФИО преподавателя' });
    }
    if (name.length > 255) {
        return res.status(400).json({ message: 'Имя слишком длинное' });
    }

    db.query('INSERT INTO teachers (name) VALUES (?)', [name], (err, result) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({ message: 'Такой преподаватель уже есть' });
            }
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        res.status(201).json({ id: result.insertId });
    });
});

app.delete('/api/comments/:id', authenticateToken, requireAdmin, (req, res) => {
    const commentId = Number(req.params.id);

    if (!Number.isInteger(commentId) || commentId <= 0) {
        return res.status(400).json({ message: 'Некорректный id комментария' });
    }

    db.query('DELETE FROM comments WHERE id = ?', [commentId], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Комментарий не найден' });
        }
        res.json({ message: 'Комментарий удалён' });
    });
});

app.put('/api/update-profile', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const login = typeof req.body.login === 'string' ? req.body.login.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!login) {
        return res.status(400).json({ message: 'Введите логин' });
    }
    if (login.length > 50) {
        return res.status(400).json({ message: 'Логин слишком длинный' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
        return res.status(400).json({ message: 'Некорректная электронная почта' });
    }

    db.query(
        'SELECT id FROM users WHERE (login = ? OR email = ?) AND id <> ? LIMIT 1',
        [login, email, userId],
        (err, existing) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ message: 'Ошибка сервера' });
            }
            if (existing.length > 0) {
                return res.status(409).json({ message: 'Логин или почта уже заняты' });
            }

            db.query('UPDATE users SET login = ?, email = ? WHERE id = ?', [login, email, userId], (err) => {
                if (err) {
                    if (err.code === 'ER_DUP_ENTRY') {
                        return res.status(409).json({ message: 'Логин или почта уже заняты' });
                    }
                    console.error(err);
                    return res.status(500).json({ message: 'Ошибка сервера' });
                }
                res.json({ login, email });
            });
        }
    );
});

app.put('/api/change-password', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const { old_password, new_password } = req.body;

    if (typeof old_password !== 'string' || typeof new_password !== 'string' || !old_password) {
        return res.status(400).json({ message: 'Заполните все поля' });
    }
    if (new_password.length < 8) {
        return res.status(400).json({ message: 'Новый пароль должен быть не короче 8 символов' });
    }
    if (new_password.length > 72) {
        return res.status(400).json({ message: 'Новый пароль слишком длинный' });
    }
    if (new_password === old_password) {
        return res.status(400).json({ message: 'Новый пароль совпадает со старым' });
    }

    db.query('SELECT password FROM users WHERE id = ? LIMIT 1', [userId], async (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (result.length === 0) {
            return res.status(404).json({ message: 'Пользователь не найден' });
        }

        try {
            const isValid = await bcrypt.compare(old_password, result[0].password);
            if (!isValid) {
                return res.status(403).json({ message: 'Неверный текущий пароль' });
            }

            const hash = await bcrypt.hash(new_password, 10);

            db.query('UPDATE users SET password = ? WHERE id = ?', [hash, userId], (err) => {
                if (err) {
                    console.error(err);
                    return res.status(500).json({ message: 'Ошибка сервера' });
                }
                res.json({ message: 'Пароль изменён' });
            });
        } catch (e) {
            console.error(e);
            res.status(500).json({ message: 'Ошибка сервера' });
        }
    });
});

app.get('/api/get-teacher-by-id', (req, res) => {
    const teacherId = Number(req.query.teacher_id);

    if (!Number.isInteger(teacherId) || teacherId <= 0) {
        return res.status(400).json({ message: 'Некорректный id преподавателя' });
    }

    const query = `
        SELECT
            t.id,
            t.name,
            (
                SELECT COUNT(*) FROM reviews
                WHERE teacher_id = t.id
            ) AS reviews_count,
            COALESCE(s.upvotes, 0) AS upvotes,
            COALESCE(s.downvotes, 0) AS downvotes,
            CASE
                WHEN COALESCE(s.upvotes, 0) + COALESCE(s.downvotes, 0) = 0 THEN NULL
                ELSE ROUND(s.upvotes / (s.upvotes + s.downvotes) * 5, 1)
            END AS score
        FROM teachers t
        LEFT JOIN (
            SELECT
                r.teacher_id,
                CAST(SUM(v.type = 'upvote') AS SIGNED) AS upvotes,
                CAST(SUM(v.type = 'downvote') AS SIGNED) AS downvotes
            FROM votes v
            JOIN reviews r ON r.id = v.review_id
            GROUP BY r.teacher_id
        ) s ON s.teacher_id = t.id
        WHERE t.id = ?
        LIMIT 1`;

    db.query(query, [teacherId], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (result.length === 0) {
            return res.status(404).json({ message: 'Преподаватель не найден' });
        }
        res.json(result[0]);
    });
});

app.get('/api/get-reviews-by-teacher', optionalAuth, (req, res) => {
    const currentUserId = req.user?.id ?? null;
    const teacherId = Number(req.query.teacher_id);

    if (!Number.isInteger(teacherId) || teacherId <= 0) {
        return res.status(400).json({ message: 'Некорректный id преподавателя' });
    }

    const query = `
        SELECT
            r.*,
            t.name AS teacher_name,
            u.login AS user_login,
            COALESCE(v.rating, 0) AS rating,
            (
                SELECT type FROM votes
                WHERE review_id = r.id AND user_id = ?
                LIMIT 1
            ) AS vote,
            DATE_FORMAT(r.created_at, '%d.%m.%Y %H:%i') AS formatted_created_at
        FROM reviews r
        LEFT JOIN teachers t ON t.id = r.teacher_id
        LEFT JOIN users u ON u.id = r.user_id
        LEFT JOIN (
            SELECT
                review_id,
                CAST(SUM(CASE
                    WHEN type = 'upvote' THEN 1
                    WHEN type = 'downvote' THEN -1
                    ELSE 0
                END) AS SIGNED) AS rating
            FROM votes
            GROUP BY review_id
        ) v ON v.review_id = r.id
        WHERE r.teacher_id = ?
        ORDER BY r.created_at DESC`;

    db.query(query, [currentUserId, teacherId], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        res.json(result);
    });
});

app.post('/api/support', authenticateToken, supportLimiter, (req, res) => {
    const userId = req.user.id;
    const subject = typeof req.body.subject === 'string' ? req.body.subject.trim().replace(/\s+/g, ' ') : '';
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';

    if (!subject) {
        return res.status(400).json({ message: 'Укажите тему обращения' });
    }
    if (subject.length > 150) {
        return res.status(400).json({ message: 'Тема слишком длинная' });
    }
    if (!message) {
        return res.status(400).json({ message: 'Опишите вашу проблему' });
    }
    if (message.length > 3000) {
        return res.status(400).json({ message: 'Сообщение слишком длинное' });
    }

    const checkQuery = `
        SELECT
            COALESCE(SUM(status <> 'closed'), 0) AS open_count,
            COALESCE(SUM(message = ? AND created_at > NOW() - INTERVAL 1 DAY), 0) AS duplicates
        FROM support_tickets
        WHERE user_id = ?`;

    db.query(checkQuery, [message, userId], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }

        if (Number(result[0].open_count) >= 3) {
            return res.status(429).json({ message: 'У вас уже есть 3 незакрытых обращения. Дождитесь ответа' });
        }
        if (Number(result[0].duplicates) > 0) {
            return res.status(409).json({ message: 'Такое обращение вы уже отправляли' });
        }

        db.query(
            'INSERT INTO support_tickets (user_id, subject, message) VALUES (?, ?, ?)',
            [userId, subject, message],
            (err, insertResult) => {
                if (err) {
                    console.error(err);
                    return res.status(500).json({ message: 'Ошибка сервера' });
                }
                res.status(201).json({ id: insertResult.insertId });
            }
        );
    });
});

app.get('/api/get-my-tickets', authenticateToken, (req, res) => {
    const query = `
        SELECT
            id,
            subject,
            message,
            status,
            DATE_FORMAT(created_at, '%d.%m.%Y %H:%i') AS formatted_created_at
        FROM support_tickets
        WHERE user_id = ?
        ORDER BY created_at DESC`;

    db.query(query, [req.user.id], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        res.json(result);
    });
});

const TICKET_STATUSES = ['open', 'in_progress', 'closed'];

app.get('/api/get-tickets', authenticateToken, requireAdmin, (req, res) => {
    const status = req.query.status;

    if (status !== undefined && !TICKET_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Некорректный статус' });
    }

    const query = `
        SELECT
            t.id,
            t.subject,
            t.message,
            t.status,
            t.user_id,
            u.login AS user_login,
            u.email AS user_email,
            DATE_FORMAT(t.created_at, '%d.%m.%Y %H:%i') AS formatted_created_at
        FROM support_tickets t
        LEFT JOIN users u ON u.id = t.user_id
        ${status ? 'WHERE t.status = ?' : ''}
        ORDER BY FIELD(t.status, 'open', 'in_progress', 'closed'), t.created_at DESC`;

    db.query(query, status ? [status] : [], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        res.json(result);
    });
});

app.put('/api/tickets/:id/status', authenticateToken, requireAdmin, (req, res) => {
    const ticketId = Number(req.params.id);
    const status = req.body.status;

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
        return res.status(400).json({ message: 'Некорректный id обращения' });
    }
    if (!TICKET_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Некорректный статус' });
    }

    db.query('UPDATE support_tickets SET status = ? WHERE id = ?', [status, ticketId], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Обращение не найдено' });
        }
        res.json({ message: 'Статус обновлён' });
    });
});






app.listen(5001, () => {
    const now = new Date();
    const mscTime = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Moscow' }));
    const formattedTime = mscTime.toISOString().replace('T', ' ').slice(0, 19);

    console.log(`Сервер запущен на порту 5001. Время по МСК: ${formattedTime}`);
});