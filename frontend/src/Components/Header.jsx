import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import styles from '../Styles/Header.module.css';
import Logo from './Logo';
import axios from 'axios';
import Loading from './Loading';

const Header = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const [user, setUser] = React.useState(null);
    const [loading, setLoading] = React.useState(false);

    React.useEffect(() => {
        setLoading(true);
        const token = localStorage.getItem('token');

        axios.get('/api/get-user-info', {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        }).then((response) => {
            setUser(response.data);
        }).catch(error => {
            console.error(error);
        })
        .finally(() => {
            setLoading(false);
        });
    }, []);


  return (
  <>
    <div className={styles.header}>
      <div className={styles.headerInner}>
        <Logo to='/' position='relative' />
        <div style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
            <p className='textButton' onClick={() => navigate('/')}>Главная</p>
            <p className='textButton' onClick={() => navigate('/teachers')}>Преподаватели</p>
            <p className='textButton' onClick={() => navigate('/users')}>Пользователи</p>
        </div>
        {loading ? 
            <Loading /> 
        :
            (user ?
            <p className='textButton' onClick={() => navigate('/account')}>{user.login}</p>
            : 
            <button type='button' className='button' onClick={() => navigate('/auth/login')}>Войти в аккаунт</button>
        )}
      </div>
    </div>
  </>
  )
}

export default Header;