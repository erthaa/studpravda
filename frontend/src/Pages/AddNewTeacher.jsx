import React from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const AddNewTeacher = () => {
    const navigate = useNavigate();

    const [name, setName] = React.useState('');
    const [submitting, setSubmitting] = React.useState(false);
    const [error, setError] = React.useState(null);

    // Без токена добавлять нельзя
    React.useEffect(() => {
        if (!localStorage.getItem('token')) {
            navigate('/auth/login');
        }
    }, [navigate]);

    const handleSubmit = (e) => {
        e.preventDefault();
        setError(null);

        const trimmedName = name.trim().replace(/\s+/g, ' ');

        if (!trimmedName) {
            setError('Введите ФИО преподавателя');
            return;
        }

        const token = localStorage.getItem('token');
        setSubmitting(true);

        axios.post('/api/teachers', {
            name: trimmedName,
        }, {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        })
        .then(() => {
            navigate('/add-new-review'); // или другой нужный маршрут
        })
        .catch((error) => {
            console.error(error);
            setError(error.response?.data?.message || 'Произошла ошибка при добавлении преподавателя');
        })
        .finally(() => {
            setSubmitting(false);
        });
    };

    return (
        <>
            <h3>Новый преподаватель</h3>
            <div className='box'>
                <form onSubmit={handleSubmit}>
                    <p className='titleDesc'>ФИО преподавателя</p>
                    <input
                        type='text'
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={255}
                        placeholder='Иванов Пётр Сергеевич'
                        required
                    />

                    {error && <p className='error'>{error}</p>}

                    <button
                        type='submit'
                        className='button'
                        disabled={submitting}
                    >
                        {submitting ? 'Добавление...' : 'Добавить преподавателя'}
                    </button>
                </form>
            </div>
        </>
    );
};

export default AddNewTeacher;