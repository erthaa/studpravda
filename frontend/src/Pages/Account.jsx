import React from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

import { useTimeModal } from '../Components/TimeModal/TimeModalContext';

import Loading from '../Components/Loading';

const Account = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { openTimeModal } = useTimeModal();

    const [userId, setUserId] = React.useState(id || null);
    const [isMyAccount, setIsMyAccount] = React.useState(!id);
    const [userInfo, setUserInfo] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);

    // Редактирование данных
    const [isEditing, setIsEditing] = React.useState(false);
    const [editLogin, setEditLogin] = React.useState('');
    const [editEmail, setEditEmail] = React.useState('');
    const [profileSubmitting, setProfileSubmitting] = React.useState(false);

    // Смена пароля
    const [isChangingPassword, setIsChangingPassword] = React.useState(false);
    const [oldPassword, setOldPassword] = React.useState('');
    const [newPassword, setNewPassword] = React.useState('');
    const [repeatPassword, setRepeatPassword] = React.useState('');
    const [passwordSubmitting, setPasswordSubmitting] = React.useState(false);

    React.useEffect(() => {
        if (!id) {
            const token = localStorage.getItem('token');
            if (token) {
                const decodedToken = jwtDecode(token);
                setUserId(decodedToken.id);
            }
        }
    }, [id]);

    React.useEffect(() => {
        if (!id) {
            const token = localStorage.getItem('token');

            axios.get('/api/get-user-info', {
                headers: {
                    Authorization: `Bearer ${token}`,
                }
            }).then((response) => {
                setUserInfo(response.data);
            }).catch(error => {
                console.error(error);
            })
            .finally(() => {
                setLoading(false);
            });
        } else {
            axios.get(`/api/get-user-info-by-id?user_id=${id}`)
            .then((response) => {
                setUserInfo(response.data);
            })
            .catch((error) => {
                console.error(error);
                setError(error.response?.data?.message || 'Произошла ошибка при получении информации о пользователе');
            })
            .finally(() => {
                setLoading(false);
            });
        }
    }, [id]);

    const startEdit = () => {
        setEditLogin(userInfo?.login || '');
        setEditEmail(userInfo?.email || '');
        setIsEditing(true);
    };

    const cancelEdit = () => {
        setIsEditing(false);
    };

    const saveProfile = (e) => {
        e.preventDefault();

        if (!editLogin.trim()) {
            return openTimeModal('Введите логин', 'warning');
        }
        if (!editEmail.trim()) {
            return openTimeModal('Введите электронную почту', 'warning');
        }

        const token = localStorage.getItem('token');
        setProfileSubmitting(true);

        axios.put('/api/update-profile', {
            login: editLogin.trim(),
            email: editEmail.trim(),
        }, {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then((response) => {
            setUserInfo((prev) => ({ ...prev, ...response.data }));
            setIsEditing(false);
            openTimeModal('Данные сохранены', 'success');
        })
        .catch(error => {
            openTimeModal(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`, 'warning');
        })
        .finally(() => {
            setProfileSubmitting(false);
        });
    };

    const closePasswordForm = () => {
        setIsChangingPassword(false);
        setOldPassword('');
        setNewPassword('');
        setRepeatPassword('');
    };

    const savePassword = (e) => {
        e.preventDefault();

        if (!oldPassword || !newPassword || !repeatPassword) {
            return openTimeModal('Заполните все поля', 'warning');
        }
        if (newPassword.length < 8) {
            return openTimeModal('Новый пароль должен быть не короче 8 символов', 'warning');
        }
        if (newPassword !== repeatPassword) {
            return openTimeModal('Пароли не совпадают', 'warning');
        }

        const token = localStorage.getItem('token');
        setPasswordSubmitting(true);

        axios.put('/api/change-password', {
            old_password: oldPassword,
            new_password: newPassword,
        }, {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then(() => {
            closePasswordForm();
            openTimeModal('Пароль изменён', 'success');
        })
        .catch(error => {
            openTimeModal(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`, 'warning');
        })
        .finally(() => {
            setPasswordSubmitting(false);
        });
    };

    return (
    <>
        <h3>Аккаунт</h3>
        <div className='box'>
            {loading ? 
                <Loading />
            : error ?
                <p>{error}</p>
            :
                <div className='profileCard'>
                    <div className='picture'>
                        <svg xmlns="http://www.w3.org/2000/svg" fill="#000000" viewBox="0 0 256 256"><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24ZM74.08,197.5a64,64,0,0,1,107.84,0,87.83,87.83,0,0,1-107.84,0ZM96,120a32,32,0,1,1,32,32A32,32,0,0,1,96,120Zm97.76,66.41a79.66,79.66,0,0,0-36.06-28.75,48,48,0,1,0-59.4,0,79.66,79.66,0,0,0-36.06,28.75,88,88,0,1,1,131.52,0Z"></path></svg>
                    </div>
                    <div className='info'>
                        {isEditing ? (
                            <form onSubmit={saveProfile}>
                                <p className='titleDesc'>Логин</p>
                                <input
                                    type='text'
                                    value={editLogin}
                                    onChange={(e) => setEditLogin(e.target.value)}
                                    maxLength={50}
                                    required
                                />
                                <p className='titleDesc'>Электронная почта</p>
                                <input
                                    type='email'
                                    value={editEmail}
                                    onChange={(e) => setEditEmail(e.target.value)}
                                    maxLength={255}
                                    required
                                />
                                <p className='titleDesc'>Уникальный идентификатор</p>
                                <p>{userId}</p>
                                <p className='titleDesc'>Тип аккаунта</p>
                                <p>{userInfo?.role}</p>

                                <span className='horizontalContainer' style={{justifyContent: 'flex-start'}}>
                                    <button type='submit' className='button' disabled={profileSubmitting}>
                                        {profileSubmitting ? 'Сохранение...' : 'Сохранить'}
                                    </button>
                                    <button type='button' className='button' onClick={cancelEdit}>
                                        Отмена
                                    </button>
                                </span>
                            </form>
                        ) : (
                            <>
                                <p className='titleDesc'>Логин</p>
                                <p>{userInfo?.login}</p>
                                <p className='titleDesc'>Электронная почта</p>
                                <p>{userInfo?.email}</p>
                                <p className='titleDesc'>Уникальный идентификатор</p>
                                <p>{userId}</p>
                                <p className='titleDesc'>Тип аккаунта</p>
                                <p>{userInfo?.role}</p>
                                {isMyAccount && (
                                    <span className='horizontalContainer' style={{justifyContent: 'flex-start'}}>
                                        <button className='button' onClick={startEdit}>
                                            Изменить данные
                                        </button>
                                        <button className='button' onClick={() => setIsChangingPassword(true)}>
                                            Сменить пароль
                                        </button>
                                        {userInfo?.role=='admin' &&
                                        <button className='button' onClick={() => navigate('/admin-tickets')}>
                                            Открыть панель обращения в поддержку
                                        </button>}
                                        <a className='button red' href='/auth/logout'>
                                            Выйти из аккаунта
                                        </a>
                                    </span>
                                )}
                            </>
                        )}
                    </div>
                </div>
            }
        </div>

        {isMyAccount && isChangingPassword && (
            <>
                <h3 style={{marginTop: '20px'}}>Смена пароля</h3>
                <div className='box'>
                    <form onSubmit={savePassword}>
                        <p className='titleDesc'>Текущий пароль</p>
                        <input
                            type='password'
                            value={oldPassword}
                            onChange={(e) => setOldPassword(e.target.value)}
                            autoComplete='current-password'
                            required
                        />
                        <p className='titleDesc'>Новый пароль</p>
                        <input
                            type='password'
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            autoComplete='new-password'
                            minLength={8}
                            required
                        />
                        <p className='titleDesc'>Повторите новый пароль</p>
                        <input
                            type='password'
                            value={repeatPassword}
                            onChange={(e) => setRepeatPassword(e.target.value)}
                            autoComplete='new-password'
                            minLength={8}
                            required
                        />

                        <span className='horizontalContainer' style={{justifyContent: 'flex-start'}}>
                            <button type='submit' className='button' disabled={passwordSubmitting}>
                                {passwordSubmitting ? 'Сохранение...' : 'Сменить пароль'}
                            </button>
                            <button type='button' className='button' onClick={closePasswordForm}>
                                Отмена
                            </button>
                        </span>
                    </form>
                </div>
            </>
        )}
    </>
  )
}

export default Account;