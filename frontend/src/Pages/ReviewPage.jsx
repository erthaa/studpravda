import React from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';

import { useTimeModal } from '../Components/TimeModal/TimeModalContext';

import Loading from '../Components/Loading';

const ReviewPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { openTimeModal } = useTimeModal();

    const [review, setReview] = React.useState(null);
    const [isAdmin, setIsAdmin] = React.useState(false);
    const [loading, setLoading] = React.useState(true);
    const [reload, setReload] = React.useState(false);
    const [error, setError] = React.useState(null);

    const [comments, setComments] = React.useState([]);
    const [commentsLoading, setCommentsLoading] = React.useState(true);
    const [reloadComments, setReloadComments] = React.useState(false);
    const [commentText, setCommentText] = React.useState('');
    const [commentSubmitting, setCommentSubmitting] = React.useState(false);

    const [isEditing, setIsEditing] = React.useState(false);
    const [editText, setEditText] = React.useState('');

    // Ревью
    React.useEffect(() => {
        const token = localStorage.getItem('token');

        axios.get(`/api/get-review-by-id?review_id=${id}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        })
        .then((response) => {
            setReview(response.data);
            setError(null);
        })
        .catch((error) => {
            console.error(error);
            setError(error.response?.data?.message || 'Произошла ошибка при получении ревью');
        })
        .finally(() => {
            setLoading(false);
            setReload(false);
        });
    }, [id, reload]);

    // Роль текущего пользователя (кнопки админа)
    React.useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) return;

        axios.get('/api/get-user-info', {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then((response) => {
            setIsAdmin(response.data.role === 'admin');
        })
        .catch((error) => {
            console.error(error);
        });
    }, []);

    const addVote = (voteType) => {
        const token = localStorage.getItem('token');

        if (!token) return navigate('/auth/login');

        axios.post('/api/add-vote', {
            review_id: review.id,
            vote_type: voteType,
        }, {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then(() => {
            setReload(true);
        })
        .catch(error => {
            openTimeModal(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`, 'warning');
        });
    };

    const startEdit = () => {
        setEditText(review.text);
        setIsEditing(true);
    };

    const cancelEdit = () => {
        setIsEditing(false);
        setEditText('');
    };

    const saveEdit = () => {
        const token = localStorage.getItem('token');

        if (!editText.trim()) {
            return openTimeModal('Текст ревью не может быть пустым', 'warning');
        }

        axios.put(`/api/reviews/${review.id}`, {
            text: editText.trim(),
        }, {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then(() => {
            cancelEdit();
            setReload(true);
        })
        .catch(error => {
            openTimeModal(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`, 'warning');
        });
    };

    const deleteReview = () => {
        if (!window.confirm('Удалить это ревью? Действие необратимо.')) return;

        const token = localStorage.getItem('token');

        axios.delete(`/api/reviews/${review.id}`, {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then(() => {
            navigate('/');
        })
        .catch(error => {
            openTimeModal(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`, 'warning');
        });
    };

    React.useEffect(() => {
        axios.get(`/api/get-comments?review_id=${id}`)
        .then((response) => {
            setComments(response.data);
        })
        .catch((error) => {
            console.error(error);
            openTimeModal(`${error.response?.data.message || 'Не удалось загрузить комментарии'}`, 'warning');
        })
        .finally(() => {
            setCommentsLoading(false);
            setReloadComments(false);
        });
    }, [id, reloadComments]);

    const addComment = (e) => {
        e.preventDefault();

        const token = localStorage.getItem('token');
        if (!token) return navigate('/auth/login');

        if (!commentText.trim()) {
            return openTimeModal('Напишите текст комментария', 'warning');
        }

        setCommentSubmitting(true);

        axios.post('/api/comments', {
            review_id: Number(id),
            text: commentText.trim(),
        }, {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then(() => {
            setCommentText('');
            setReloadComments(true);
        })
        .catch(error => {
            openTimeModal(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`, 'warning');
        })
        .finally(() => {
            setCommentSubmitting(false);
        });
    };

    const deleteComment = (commentId) => {
        if (!window.confirm('Удалить этот комментарий?')) return;

        const token = localStorage.getItem('token');

        axios.delete(`/api/comments/${commentId}`, {
            headers: { Authorization: `Bearer ${token}` },
        })
        .then(() => {
            setReloadComments(true);
        })
        .catch(error => {
            openTimeModal(`${error.response?.data.message || 'Произошла неизвестная ошибка. Попробуйте повторить позднее'}`, 'warning');
        });
    };

    return (
        <>
            <h3>Ревью</h3>
            {loading ?
                <Loading />
            : error ?
                <div className='box'>
                    <p>{error}</p>
                </div>
            :
            <>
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

                    {isEditing ? (
                        <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            rows={8}
                        />
                    ) : (
                        <p>{review.text}</p>
                    )}

                    {isAdmin && (
                        <span className='horizontalContainer' style={{justifyContent: 'flex-end'}}>
                            {isEditing ? (
                                <>
                                    <button className='button' onClick={saveEdit}>
                                        Сохранить
                                    </button>
                                    <button className='button' onClick={cancelEdit}>
                                        Отмена
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button className='button' onClick={startEdit}>
                                        Редактировать
                                    </button>
                                    <button className='button red' onClick={deleteReview}>
                                        Удалить
                                    </button>
                                </>
                            )}
                        </span>
                    )}

                    <div className='horizontalLine'></div>

                    <span className='horizontalContainer' style={{justifyContent: 'flex-end'}}>
                        <p className='monoText'>{review.rating}</p>
                        {review.vote === 'downvote' ?
                        <svg onClick={() => addVote('downvote')} className='icon' xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="#b00202" viewBox="0 0 256 256"><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm37.66-85.66a8,8,0,0,1,0,11.32l-32,32a8,8,0,0,1-11.32,0l-32-32a8,8,0,0,1,11.32-11.32L120,148.69V88a8,8,0,0,1,16,0v60.69l18.34-18.35A8,8,0,0,1,165.66,130.34Z"></path></svg>
                        :
                        <svg onClick={() => addVote('downvote')} className='icon' xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="#b00202" viewBox="0 0 256 256"><path d="M208.49,152.49l-72,72a12,12,0,0,1-17,0l-72-72a12,12,0,0,1,17-17L116,187V40a12,12,0,0,1,24,0V187l51.51-51.52a12,12,0,0,1,17,17Z"></path></svg>}

                        {review.vote === 'upvote' ?
                        <svg onClick={() => addVote('upvote')} className='icon' xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="#008814" viewBox="0 0 256 256"><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm37.66-101.66a8,8,0,0,1-11.32,11.32L136,107.31V168a8,8,0,0,1-16,0V107.31l-18.34,18.35a8,8,0,0,1-11.32-11.32l32-32a8,8,0,0,1,11.32,0Z"></path></svg>
                        :
                        <svg onClick={() => addVote('upvote')} className='icon' xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="#008814" viewBox="0 0 256 256"><path d="M208.49,120.49a12,12,0,0,1-17,0L140,69V216a12,12,0,0,1-24,0V69L64.49,120.49a12,12,0,0,1-17-17l72-72a12,12,0,0,1,17,0l72,72A12,12,0,0,1,208.49,120.49Z"></path></svg>}
                    </span>
                </div>
                {review && (
                    <>
                        <h3 style={{marginTop: '20px'}}>Комментарии ({comments.length})</h3>
                        <div className='box'>
                            <form onSubmit={addComment}>
                                <textarea
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                    rows={3}
                                    maxLength={1000}
                                    placeholder='Написать комментарий...'
                                />
                                <span className='horizontalContainer' style={{justifyContent: 'flex-end'}}>
                                    <button type='submit' className='button' disabled={commentSubmitting}>
                                        {commentSubmitting ? 'Отправка...' : 'Отправить'}
                                    </button>
                                </span>
                            </form>

                            <div className='horizontalLine'></div>

                            {commentsLoading ? (
                                <Loading />
                            ) : comments.length === 0 ? (
                                <p className='titleDesc'>Комментариев пока нет</p>
                            ) : (
                                comments.map((comment) => (
                                    <div key={comment.id}>
                                        <span className='horizontalContainer'>
                                            <p className='monoText'>{comment.user_login}</p>
                                            <p className='titleDesc'>{comment.formatted_created_at}</p>
                                        </span>
                                        <p>{comment.text}</p>
                                        {isAdmin && (
                                            <span className='horizontalContainer' style={{justifyContent: 'flex-end'}}>
                                                <button className='button red' onClick={() => deleteComment(comment.id)}>
                                                    Удалить
                                                </button>
                                            </span>
                                        )}
                                        <div className='horizontalLine'></div>
                                    </div>
                                ))
                            )}
                        </div>
                    </>
                )}
            </>
            }
        </>
    );
};

export default ReviewPage;