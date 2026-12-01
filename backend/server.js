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
app.get('/api/get-teachers', authenticateToken, (req, res) => {
    const query = `
        SELECT
            t.*,
            COALESCE(v.rating, 0) AS rating
        FROM teachers t
        LEFT JOIN (
            SELECT
                r.teacher_id,
                CAST(SUM(CASE
                    WHEN v.type = 'upvote' THEN 1
                    WHEN v.type = 'downvote' THEN -1
                    ELSE 0
                END) AS SIGNED) AS rating
            FROM reviews r
            JOIN votes v ON v.review_id = r.id
            GROUP BY r.teacher_id
        ) v ON v.teacher_id = t.id`;

    db.query(query, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Ошибка сервера' });
        }
        res.json(result);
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






app.listen(5001, () => {
    const now = new Date();
    const mscTime = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Moscow' }));
    const formattedTime = mscTime.toISOString().replace('T', ' ').slice(0, 19);

    console.log(`Сервер запущен на порту 5001. Время по МСК: ${formattedTime}`);
});