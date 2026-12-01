import React from 'react';

import HeaderWithBack from '../Components/HeaderWithBack';

const PrivacyPolicy = () => {
  return (
    <div className='main'>
        <HeaderWithBack />
        <div style={{padding: '10px 0', borderBottom: '1px solid #e5e5e5'}}>
            <h1>Пользовательское соглашение и политика конфиденциальности</h1>
            <a className='description'>Дата изменения: 01.01.2026</a>
        </div>
        <div style={{padding: '10px 0', display: 'flex', flexDirection: 'column'}}>
            <a>Lorem ipsum dolor sit amet, consectetur adipisicing elit. Praesentium aliquam nobis impedit quisquam quod pariatur non cupiditate dolore ullam repellendus fugiat, necessitatibus maiores esse aperiam consectetur repudiandae quia quidem doloribus!</a>
            <br/>
            <a>Lorem ipsum dolor sit amet, consectetur adipisicing elit. Praesentium aliquam nobis impedit quisquam quod pariatur non cupiditate dolore ullam repellendus fugiat, necessitatibus maiores esse aperiam consectetur repudiandae quia quidem doloribus!</a>
            <br/>
            <a>Lorem ipsum dolor sit amet, consectetur adipisicing elit. Praesentium aliquam nobis impedit quisquam quod pariatur non cupiditate dolore ullam repellendus fugiat, necessitatibus maiores esse aperiam consectetur repudiandae quia quidem doloribus!</a>
        </div>
    </div>
  )
}

export default PrivacyPolicy;