import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const NavigationScroll = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        // Automatic scroll reset on route change
        window.scrollTo({
            top: 0,
            left: 0,
            behavior: 'instant' // Instant is better for navigation to avoid seeing the old page scroll
        });
    }, [pathname]);

    return null;
};

export default NavigationScroll;
