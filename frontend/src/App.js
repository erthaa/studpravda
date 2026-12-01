import React from 'react';
import './App.css';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation
} from "react-router-dom";
import { ModalProvider } from './Components/Modal/ModalContext';
import { TimeModalProvider } from './Components/TimeModal/TimeModalContext';

import Index from './Pages/Index';
import Account from './Pages/Account';
import Users from './Pages/Users';
import Teachers from './Pages/Teachers';
import Fields from './Pages/Fields'
import NotFound from './Pages/NotFound';
import AddNewReview from './Pages/AddNewReview';
import ReviewPage from './Pages/ReviewPage';
import AddNewTeacher from './Pages/AddNewTeacher';
import TeacherPage from './Pages/TeacherPage';

import Login from './Pages/Login';
import Registration from './Pages/Registration';
import Logout from './Components/Logout';

import PrivateRoute from './Components/PrivateRoute';
import PublicRoute from './Components/PublicRoute';
import { HFWrapper } from './Components/HFWrapper';
import RouteTitleUpdater from './Components/RouteTitleUpdater';
import Support from './Pages/Support';
import AdminTickets from './Pages/AdminTickets';

function App() {
  return (
    <ModalProvider>
        <TimeModalProvider>
            <div className="App">
                <HFWrapper>
                <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/review/:id" element={<PrivateRoute><ReviewPage /></PrivateRoute>} />
                <Route path="/add-new-review" element={<PrivateRoute><AddNewReview /></PrivateRoute>} />
                <Route path="/account" element={<PrivateRoute><Account /></PrivateRoute>} />
                <Route path="/account/:id" element={<PrivateRoute><Account /></PrivateRoute>} />
                <Route path="/users" element={<PrivateRoute><Users /></PrivateRoute>} />
                <Route path="/teachers" element={<PrivateRoute><Teachers /></PrivateRoute>} />
                <Route path="/teacher/:id" element={<PrivateRoute><TeacherPage /></PrivateRoute>} />
                <Route path="/add-new-teacher" element={<PrivateRoute><AddNewTeacher /></PrivateRoute>} />
                <Route path="/fields" element={<PrivateRoute><Fields /></PrivateRoute>} />
                <Route path="/support" element={<PrivateRoute><Support /></PrivateRoute>} />
                <Route path="/admin-tickets" element={<PrivateRoute><AdminTickets /></PrivateRoute>} />
                <Route path="/auth/login" element={<PublicRoute><Login /></PublicRoute>} />
                <Route path="/auth/registration" element={<PublicRoute><Registration /></PublicRoute>} />
                <Route path="/auth/logout" element={<Logout />} />
                <Route path="*" element={<NotFound />} />
                </Routes>
                </HFWrapper>
            </div>
        <RouteTitleUpdater/>
        </TimeModalProvider>
    </ModalProvider>
  );
}

export default App;
