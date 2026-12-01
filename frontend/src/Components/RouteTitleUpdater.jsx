import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';

const RouteTitleUpdater = () => {
    const location = useLocation();

    useEffect(() => {
        switch (location.pathname) {
            case '/':
                document.title = 'Главная — Студправда';
                break;
            case '/auth/login':
                document.title = 'Вход — Студправда';
                break;
            case '/auth/registration':
                document.title = 'Регистрация — Студправда';
                break;
            case '/auth/logout':
                document.title = 'Выполняется выход — Студправда';
                break;
            case '/account':
                document.title = 'Аккаунт — Студправда';
                break;
            default:
                document.title = 'Студправда';
        }
    }, [location]);

    return null;
};

export default RouteTitleUpdater;
