import './App.css';
import Referee from './components/Referee/Referee';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import SignUpForm from './SignUpForm';
function App() {//password is some -- something2
  return (
    <div id='app'>
      
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SignUpForm />} />
        <Route path="/referee" element={<Referee />} />
      </Routes>
    </BrowserRouter>
    </div>
  );
}

export default App;
