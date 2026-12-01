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
                <img className={styles.logo} src='/img/logo/logo-main-200px-black.png' alt='TaksaHouse' />
            </div>
            <p>Проект Распопов И.С., Щепетов А.А., Семеняго С.С., Чечнев И.И.</p>
        </div>
    </div>
  </>
  )
}

export default Header;