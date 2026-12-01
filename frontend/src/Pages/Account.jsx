import React from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

import Loading from '../Components/Loading';

const Account = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [userId, setUserId] = React.useState(id || null);
    const [isMyAccount, setIsMyAccount] = React.useState(!id);
    const [userInfo, setUserInfo] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);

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
                        <p className='titleDesc'>Логин</p>
                        <p>{userInfo?.login}</p>
                        <p className='titleDesc'>Электронная почта</p>
                        <p>{userInfo?.email}</p>
                        <p className='titleDesc'>Уникальный идентификатор</p>
                        <p>{userId}</p>
                        <p className='titleDesc'>Тип аккаунта</p>
                        <p>{userInfo?.role}</p>
                        {isMyAccount &&
                        <a className='button red' href='/auth/logout'>
                            Выйти из аккаунта
                        </a>}
                    </div>
                </div>
            }
        </div>
    </>
  )
}

export default Account;