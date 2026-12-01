import React from 'react';
import { useNavigate } from 'react-router-dom';

import styles from '../Styles/Footer.module.css';

const Header = ({ formInfo }) => {
  const navigate = useNavigate();

  return (
  <>
    <div className={styles.footer}>
        <div className={styles.footerInner}>
            <div className={styles.verticalBlock}>
                <img className={styles.logo} src='/img/logo/logo-main.png' alt='Студправда' />
            </div>
            <div
              style={{display: 'flex', flexDirection: 'column', alignItems: 'end', gap: '10px'}}
            >
              <a href="/support" className='button'>Отправить обращение в поддержку</a>
              <p>Проект Распопов И.С., Щепетов А.А., Семеняго С.С., Чечнев И.И.</p>
            </div>
        </div>
    </div>
  </>
  )
}

export default Header;