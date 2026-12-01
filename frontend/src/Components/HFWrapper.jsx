import React from 'react';
import Header from './Header';
import Footer from './Footer';

export function HFWrapper({ children }) {
    return (
    <>
        <Header/>
            <div className='mainWrapper'>
                {children}
            </div>
        <Footer />
    </>
    )
}
