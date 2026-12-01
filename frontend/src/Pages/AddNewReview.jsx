import React from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

import Loading from '../Components/Loading';

const AddNewReview = () => {
    const navigate = useNavigate();

    const [userId, setUserId] = React.useState(null);
    const [teachers, setTeachers] = React.useState([]);
    const [teacherId, setTeacherId] = React.useState('');
    const [text, setText] = React.useState('');

    const [loading, setLoading] = React.useState(true);
    const [submitting, setSubmitting] = React.useState(false);
    const [error, setError] = React.useState(null);

    // Получаем id автора из токена (пользователь его не видит)
    React.useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/auth/login');
            return;
        }
        try {
            const decodedToken = jwtDecode(token);
            setUserId(decodedToken.id);
        } catch (e) {
            console.error(e);
            navigate('/auth/login');
        }
    }, [navigate]);

    // Загружаем список преподавателей
    React.useEffect(() => {
        const token = localStorage.getItem('token');
        axios.get('/api/get-teachers', {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        })
            .then((response) => {
                setTeachers(response.data);
            })
            .catch((error) => {
                console.error(error);
                setError(error.response?.data?.message || 'Не удалось загрузить список преподавателей');
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    const handleSubmit = (e) => {
        e.preventDefault();
        setError(null);

        if (!teacherId) {
            setError('Выберите преподавателя');
            return;
        }
        if (!text.trim()) {
            setError('Напишите текст ревью');
            return;
        }

        const token = localStorage.getItem('token');
        setSubmitting(true);

        axios.post('/api/reviews', {
            user_id: userId,
            teacher_id: Number(teacherId),
            text: text.trim(),
        }, {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        })
        .then(() => {
            navigate(`/reviews`); // поменяйте на нужный маршрут
        })
        .catch((error) => {
            console.error(error);
            setError(error.response?.data?.message || 'Произошла ошибка при отправке ревью');
        })
        .finally(() => {
            setSubmitting(false);
        });
    };

    return (
        <>
            <h3>Новое ревью</h3>
            <div className='box'>
                {loading ?
                    <Loading />
                :
                    <form onSubmit={handleSubmit}>
                        <p className='titleDesc'>Преподаватель</p>
                        <select
                            value={teacherId}
                            onChange={(e) => setTeacherId(e.target.value)}
                            required
                        >
                            <option value='' disabled>Выберите преподавателя</option>
                            {teachers.map((teacher) => (
                                <option key={teacher.id} value={teacher.id}>
                                    {teacher.name}
                                </option>
                            ))}
                        </select>

                        <p className='titleDesc'>Текст ревью</p>
                        <textarea
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            rows={6}
                            placeholder='Расскажите о своём опыте...'
                            required
                        />

                        {error && <p className='error'>{error}</p>}

                        <button
                            type='submit'
                            className='button'
                            disabled={submitting}
                        >
                            {submitting ? 'Отправка...' : 'Отправить ревью'}
                        </button>
                    </form>
                }
            </div>
        </>
    );
};

export default AddNewReview;