import { useState } from 'react';
import styles from './SearchBar.module.css';

export default function SearchBar({ onSearch }) {
  const [query, setQuery] = useState('');
  const [showKeyboard, setShowKeyboard] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(query);
    setShowKeyboard(false);
  };

  return (
    <div className={styles.searchContainer}>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar..."
          onFocus={() => setShowKeyboard(true)}
        />
        <button type="submit">Buscar</button>
      </form>
      {showKeyboard && (
        <div className={styles.virtualKeyboard}>
          {/* Teclado simplificado para TV */}
          <button onClick={() => setQuery(q => q + 'a')}>A</button>
          <button onClick={() => setQuery(q => q + 'b')}>B</button>
          <button onClick={() => setQuery(q => q + 'c')}>C</button>
          {/* ... outros botões */}
        </div>
      )}
    </div>
  );
}
