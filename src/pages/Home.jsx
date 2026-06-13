import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase/config';
import { signOut } from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  orderBy
} from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';

function Home() {
  const [todos, setTodos] = useState([]);
  const [newTodo, setNewTodo] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const user = auth.currentUser;

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'todos'), 
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const todosArr = [];
      querySnapshot.forEach((doc) => {
        todosArr.push({ ...doc.data(), id: doc.id });
      });
      setTodos(todosArr);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching todos: ", error);
      // fallback if index is missing
      if (error.message.includes('index')) {
        console.warn("Index building. Fetching without orderBy.");
        const fallbackQ = query(collection(db, 'todos'), where('userId', '==', user.uid));
        onSnapshot(fallbackQ, (snapshot) => {
          const arr = [];
          snapshot.forEach((d) => arr.push({ ...d.data(), id: d.id }));
          setTodos(arr);
          setLoading(false);
        });
      }
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (err) {
      console.error("Failed to log out", err);
    }
  };

  const addTodo = async (e) => {
    e.preventDefault();
    if (newTodo.trim() === '') return;

    try {
      await addDoc(collection(db, 'todos'), {
        text: newTodo,
        completed: false,
        userId: user.uid,
        createdAt: serverTimestamp()
      });
      setNewTodo('');
    } catch (err) {
      console.error("Error adding document: ", err);
    }
  };

  const toggleComplete = async (todo) => {
    try {
      await updateDoc(doc(db, 'todos', todo.id), {
        completed: !todo.completed
      });
    } catch (err) {
      console.error("Error updating document: ", err);
    }
  };

  const deleteTodo = async (id) => {
    try {
      await deleteDoc(doc(db, 'todos', id));
    } catch (err) {
      console.error("Error deleting document: ", err);
    }
  };

  return (
    <div className="todo-container glass-container" style={{ maxWidth: '800px' }}>
      <div className="todo-header">
        <h2>My Tasks</h2>
        <div>
          <span style={{ marginRight: '1rem', color: 'var(--text-secondary)' }}>
            {user?.email}
          </span>
          <button className="btn btn-secondary" onClick={handleLogout} style={{ padding: '0.5rem 1rem' }}>
            Logout
          </button>
        </div>
      </div>

      <form className="todo-form" onSubmit={addTodo}>
        <input 
          type="text" 
          className="form-control" 
          placeholder="What needs to be done?" 
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
        />
        <button type="submit" className="btn">Add Task</button>
      </form>

      {loading ? (
        <p className="text-center text-secondary">Loading tasks...</p>
      ) : (
        <ul className="todo-list">
          {todos.length === 0 ? (
            <p className="text-center text-secondary mt-4">No tasks yet. Add one above!</p>
          ) : (
            todos.map((todo) => (
              <li key={todo.id} className={`todo-item ${todo.completed ? 'completed' : ''}`}>
                <input 
                  type="checkbox" 
                  className="todo-checkbox"
                  checked={todo.completed}
                  onChange={() => toggleComplete(todo)}
                />
                <span className="todo-text" onClick={() => toggleComplete(todo)}>
                  {todo.text}
                </span>
                <button className="btn-danger" onClick={() => deleteTodo(todo.id)}>
                  Delete
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

export default Home;
