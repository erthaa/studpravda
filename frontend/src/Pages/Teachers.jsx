import React from 'react';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import { useNavigate } from 'react-router-dom';

import { useTimeModal } from '../Components/TimeModal/TimeModalContext';

import HeaderWithBack from '../Components/HeaderWithBack';
import BanUserModal from '../Components/BanUserModal';

import Loading from '../Components/Loading';

import styles from '../Styles/Account.module.css';

const Teachers = () => {
    const { openTimeModal } = useTimeModal();
    const navigate = useNavigate();
    const [users, setUsers] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [warning, setWarning] = React.useState('');
    const [reload, setReload] = React.useState(true);

    const [myUserId, setMyUserId] = React.useState(null);
    const [isAdmin, setIsAdmin] = React.useState(false);

    React.useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
        const decodedToken = jwtDecode(token);
            setIsAdmin(decodedToken.role === 'admin');
            setMyUserId(decodedToken.id);
        }
    }, []);

    React.useEffect(() => {
        const token = localStorage.getItem('token');

        axios.get('/api/get-teachers', {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        }).then((response) => {
            setUsers(response.data);
        }).catch((error) => {
            setWarning(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`);
        }).finally(() => {
            setReload(false);
            setLoading(false);
        });
    }, [reload]);

    const [isDeleteModal, setIsDeleteModal] = React.useState(false);
    const [selectedUserId, setSelectedUserId] = React.useState('');

    return (
        <>
            {isDeleteModal && <BanUserModal closeModal={() => {setIsDeleteModal(false)}} userId={selectedUserId} onSuccess={() => {setReload(true)}} />}

            <div className='horizontalContainer'>
                <h3>Преподаватели</h3>
                <a
                    href='/add-new-teacher'
                    className='button'
                >
                    Добавить
                </a>
            </div>
            {loading ? <Loading />
            : warning ? <div className='line'><a>{warning}</a></div>
            : 
            <>
            <div className='line header'>
                <a style={{width: '40%'}}>{'Имя'}</a>
                <a style={{width: '60%'}}>{'Общий рейтинг на основе ревью'}</a>
            </div>
            {users.map((user) => (
                <div className='line' key={user.id}>
                    <a className='textButton' style={{width: '40%'}} onClick={() => navigate(`/teacher/${user.id}`)}>
                        {user?.name}
                    </a>
                    <a style={{width: '30%'}}>
                        {user.score !== null ? `${user.score} / 5` : 'нет оценок'}
                    </a>
                    <a style={{width: '30%'}}>
                        <span style={{color: '#008814'}}>+{user.upvotes}</span>
                        {' / '}
                        <span style={{color: '#b00202'}}>-{user.downvotes}</span>
                    </a>
                </div>
            ))}
            </>}
        </>
    )
}

export default Teachers;