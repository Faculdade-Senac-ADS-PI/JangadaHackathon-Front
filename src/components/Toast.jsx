import { useEffect } from 'react';

export default function Toast({ msg, desfazer, fechar }) {
  useEffect(() => {
    const t = setTimeout(fechar, 6000);
    return () => clearTimeout(t);
  }, [fechar]);

  return (
    <div className="toast" role="status">
      <span>{msg}</span>
      {desfazer && <button className="btn-link" onClick={desfazer}>Desfazer</button>}
    </div>
  );
}
