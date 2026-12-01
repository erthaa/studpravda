import React from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

import { useTimeModal } from '../Components/TimeModal/TimeModalContext';

import Loading from '../Components/Loading';

const STATUS_LABELS = {
    open: 'Открыто',
    in_progress: 'В работе',
    closed: 'Закрыто',
};

const Support = () => {
    const navigate = useNavigate();
    const { openTimeModal } = useTimeModal();

    const [subject, setSubject] = React.useState('');
    const [message, setMessage] = React.useState('');
    const [submitting, setSubmitting] = React.useState(false);

    const [tickets, setTickets] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [reload, setReload] = React.useState(false);

    React.useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/auth/login');
            return;
        }

        axios.get('/api/get-my-tickets', {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then((response) => {
            setTickets(Array.isArray(response.data) ? response.data : []);
        })
        .catch((error) => {
            console.error(error);
            openTimeModal(`${error.response?.data.message || 'Не удалось загрузить обращения'}`, 'warning');
        })
        .finally(() => {
            setLoading(false);
            setReload(false);
        });
    }, [reload, navigate]);

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!subject.trim()) {
            return openTimeModal('Укажите тему обращения', 'warning');
        }
        if (!message.trim()) {
            return openTimeModal('Опишите вашу проблему', 'warning');
        }

        const token = localStorage.getItem('token');
        setSubmitting(true);

        axios.post('/api/support', {
            subject: subject.trim(),
            message: message.trim(),
        }, {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then(() => {
            setSubject('');
            setMessage('');
            setReload(true);
            openTimeModal('Обращение отправлено', 'success');
        })
        .catch((error) => {
            openTimeModal(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`, 'warning');
        })
        .finally(() => {
            setSubmitting(false);
        });
    };

    return (
        <>
            <h3>Поддержка</h3>
            <div className='box'>
                <form onSubmit={handleSubmit}>
                    <p className='titleDesc'>Тема</p>
                    <input
                        type='text'
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        maxLength={150}
                        placeholder='Кратко опишите суть обращения'
                        required
                    />

                    <p className='titleDesc'>Сообщение</p>
                    <textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        rows={6}
                        maxLength={3000}
                        placeholder='Опишите проблему или вопрос подробно...'
                        required
                    />

                    <span className='horizontalContainer' style={{justifyContent: 'flex-end'}}>
                        <button type='submit' className='button' disabled={submitting}>
                            {submitting ? 'Отправка...' : 'Отправить'}
                        </button>
                    </span>
                </form>
            </div>

            <h3 style={{marginTop: '20px'}}>Мои обращения ({tickets.length})</h3>
            {loading ? (
                <Loading />
            ) : tickets.length === 0 ? (
                <div className='box'>
                    <p className='titleDesc'>Обращений пока нет</p>
                </div>
            ) : (
                <div className='pageGrid'>
                    {tickets.map((ticket) => (
                        <div className='box' key={ticket.id}>
                            <span className='horizontalContainer'>
                                <p className='titleDesc'>тема</p>
                                <p className='monoText' style={{textAlign: 'end'}}>{ticket.subject}</p>
                            </span>
                            <span className='horizontalContainer'>
                                <p className='titleDesc'>статус</p>
                                <p className='monoText'>{STATUS_LABELS[ticket.status] || ticket.status}</p>
                            </span>
                            <span className='horizontalContainer'>
                                <p className='titleDesc'>отправлено</p>
                                <p className='monoText'>{ticket.formatted_created_at}</p>
                            </span>
                            <div className='horizontalLine'></div>
                            <p>{ticket.message}</p>
                        </div>
                    ))}
                </div>
            )}
        </>
    );
};

export default Support;