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

const AdminTickets = () => {
    const navigate = useNavigate();
    const { openTimeModal } = useTimeModal();

    const [isAdmin, setIsAdmin] = React.useState(false);
    const [tickets, setTickets] = React.useState([]);
    const [filter, setFilter] = React.useState('all');
    const [loading, setLoading] = React.useState(true);
    const [reload, setReload] = React.useState(false);

    // Проверка роли (реальная защита на сервере, это только чтобы не показывать пустую страницу)
    React.useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/auth/login');
            return;
        }

        axios.get('/api/get-user-info', {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then((response) => {
            if (response.data.role === 'admin') {
                setIsAdmin(true);
            } else {
                navigate('/');
            }
        })
        .catch((error) => {
            console.error(error);
            navigate('/');
        });
    }, [navigate]);

    React.useEffect(() => {
        if (!isAdmin) return;

        const token = localStorage.getItem('token');

        axios.get('/api/get-tickets', {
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
    }, [isAdmin, reload]);

    const changeStatus = (ticketId, status) => {
        const token = localStorage.getItem('token');

        axios.put(`/api/tickets/${ticketId}/status`, { status }, {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then(() => {
            setReload(true);
        })
        .catch((error) => {
            openTimeModal(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`, 'warning');
        });
    };

    const counts = React.useMemo(() => ({
        all: tickets.length,
        open: tickets.filter((t) => t.status === 'open').length,
        in_progress: tickets.filter((t) => t.status === 'in_progress').length,
        closed: tickets.filter((t) => t.status === 'closed').length,
    }), [tickets]);

    const visibleTickets = filter === 'all'
        ? tickets
        : tickets.filter((t) => t.status === filter);

    return (
        <>
            <h3>Обращения в поддержку</h3>

            <span className='horizontalContainer' style={{justifyContent: 'flex-start', flexWrap: 'wrap'}}>
                {['all', 'open', 'in_progress', 'closed'].map((key) => (
                    <button
                        key={key}
                        className={filter === key ? 'button' : 'button red'}
                        onClick={() => setFilter(key)}
                    >
                        {key === 'all' ? 'Все' : STATUS_LABELS[key]} ({counts[key]})
                    </button>
                ))}
            </span>

            {loading ? (
                <Loading />
            ) : visibleTickets.length === 0 ? (
                <div className='box' style={{marginTop: '20px'}}>
                    <p className='titleDesc'>Обращений нет</p>
                </div>
            ) : (
                <div className='pageGrid' style={{marginTop: '20px'}}>
                    {visibleTickets.map((ticket) => (
                        <div className='box' key={ticket.id}>
                            <span className='horizontalContainer'>
                                <p className='titleDesc'>тема</p>
                                <p className='monoText' style={{textAlign: 'end'}}>{ticket.subject}</p>
                            </span>
                            <span className='horizontalContainer'>
                                <p className='titleDesc'>автор</p>
                                <a className='monoText' href={`/account/${ticket.user_id}`}>{ticket.user_login}</a>
                            </span>
                            <span className='horizontalContainer'>
                                <p className='titleDesc'>почта</p>
                                <p className='monoText'>{ticket.user_email}</p>
                            </span>
                            <span className='horizontalContainer'>
                                <p className='titleDesc'>отправлено</p>
                                <p className='monoText'>{ticket.formatted_created_at}</p>
                            </span>

                            <div className='horizontalLine'></div>

                            <p>{ticket.message}</p>

                            <div className='horizontalLine'></div>

                            <span className='horizontalContainer'>
                                <p className='titleDesc'>статус</p>
                                <select
                                    value={ticket.status}
                                    onChange={(e) => changeStatus(ticket.id, e.target.value)}
                                >
                                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                                        <option key={value} value={value}>{label}</option>
                                    ))}
                                </select>
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </>
    );
};

export default AdminTickets;