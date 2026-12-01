import React, { useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

import { useTimeModal } from '../Components/TimeModal/TimeModalContext';

import Loading from '../Components/Loading';

import styles from '../Styles/Index.module.css';

const Index = () => {
    const navigate = useNavigate();
    const { openTimeModal } = useTimeModal();

    const [warning, setWarning] = React.useState('');
    const [loading, setLoading] = React.useState(true);
    const [reload, setReload] = React.useState(true);

    const [formInfo, setFormInfo] = React.useState({
        id: '',
    });

    React.useEffect(() => {
        const token = localStorage.getItem('token');
        axios.get('/api/get-reviews', {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        })
        .then((response) => {
            setFormInfo(response.data);
        }).catch(error => {
            setWarning(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`);
        })
        .finally(() => {
            setLoading(false);
            setReload(false);
        });
    }, [reload]);

    const addVote = (reviewId, voteType) => {
        const token = localStorage.getItem('token');

        if (!token) return navigate('/auth/login');

        axios.post('/api/add-vote', {
            review_id: reviewId,
            vote_type: voteType
        },
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        })
        .then((response) => {
            setReload(true);
        })
        .catch(error => {
            openTimeModal(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`, 'warning');

        })
        .finally(() => {
            setLoading(false);
        })
    }

    return (
    <>
        {loading ? <Loading />
        : warning ? <div className='line'><a>{warning}</a></div>
        :
        <>
        <div className='horizontalContainer'>
            <h3>Ревью</h3>
            <button type='button' className='button'>
                Добавить
            </button>
        </div>
        <div className='pageGrid'>
        {formInfo.map((review, index) => (
            <div className='box'>
                <span className='horizontalContainer'>
                    <p className='titleDesc'>преподаватель</p>
                    <p className='monoText'>{review.teacher_name}</p>
                </span>
                <span className='horizontalContainer'>
                    <p className='titleDesc'>автор</p>
                    <p className='monoText'>{review.user_login}</p>
                </span>
                <span className='horizontalContainer'>
                    <p className='titleDesc'>время опубликования</p>
                    <p className='monoText'>{review.formatted_created_at}</p>
                </span>
                <div className='horizontalLine'></div>
                <p>{review.text}</p>
                <div className='horizontalLine'></div>
                <span className='horizontalContainer' style={{justifyContent: 'flex-end'}}>
                    <p className='monoText'>{review.rating}</p>
                    {review.vote=='downvote' ? 
                    <svg onClick={() => addVote(review.id, 'downvote')}className='icon' xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="#b00202" viewBox="0 0 256 256"><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm37.66-85.66a8,8,0,0,1,0,11.32l-32,32a8,8,0,0,1-11.32,0l-32-32a8,8,0,0,1,11.32-11.32L120,148.69V88a8,8,0,0,1,16,0v60.69l18.34-18.35A8,8,0,0,1,165.66,130.34Z"></path></svg>
                    :
                    <svg onClick={() => addVote(review.id, 'downvote')} className='icon' xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="#b00202" viewBox="0 0 256 256"><path d="M208.49,152.49l-72,72a12,12,0,0,1-17,0l-72-72a12,12,0,0,1,17-17L116,187V40a12,12,0,0,1,24,0V187l51.51-51.52a12,12,0,0,1,17,17Z"></path></svg>}

                    {review.vote=='upvote' ? 
                    <svg onClick={() => addVote(review.id, 'upvote')}  className='icon' xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="#008814" viewBox="0 0 256 256"><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm37.66-101.66a8,8,0,0,1-11.32,11.32L136,107.31V168a8,8,0,0,1-16,0V107.31l-18.34,18.35a8,8,0,0,1-11.32-11.32l32-32a8,8,0,0,1,11.32,0Z"></path></svg>
                    :
                    <svg onClick={() => addVote(review.id, 'upvote')} className='icon' xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="#008814" viewBox="0 0 256 256"><path d="M208.49,120.49a12,12,0,0,1-17,0L140,69V216a12,12,0,0,1-24,0V69L64.49,120.49a12,12,0,0,1-17-17l72-72a12,12,0,0,1,17,0l72,72A12,12,0,0,1,208.49,120.49Z"></path></svg>}
                </span>
            </div>
        ))}
        </div>
        </>}
    </>
  );
};

export default Index;
