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
                <button
                    type='button'
                    className='button'
                >
                    Добавить
                </button>
            </div>
            {loading ? <Loading />
            : warning ? <div className='line'><a>{warning}</a></div>
            : 
            <>
            <div className='line header'>
                <a style={{width: '40%'}}>{'Имя'}</a>
                <a style={{width: '40%'}}>{'Общий рейтинг на основе ревью'}</a>
                <a style={{width: '20%', display: 'flex', flexDirection: 'column'}}>
                    {'Действия'}
                </a>
            </div>
            {users.map((user) => (
                <div className='line'>
                    <a className='textButton' style={{width: '40%'}} onClick={() => navigate(`/teacher/${user.id}`)}>{user?.name}</a>
                    <a style={{width: '40%'}}>{user.rating}</a>
                    <a style={{width: '20%', display: 'flex', flexDirection: 'column'}}>
                        {(isAdmin && user.id !== myUserId) &&<button style={{width: '100%'}} type='button' className='button red' onClick={() => {setIsDeleteModal(true); setSelectedUserId(user.id)}}>Удалить аккаунт</button>}
                    </a>
                </div>
            ))}
            </>}
        </>
    )
}

export default Teachers;