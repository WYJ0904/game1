import { Navigate } from 'react-router-dom';

/**
 * The Stage 1 prototype has been promoted to the formal /workbench route.
 * Keep /prototype redirecting cleanly so prior review links still work.
 */
export function PrototypePage() {
  return <Navigate to="/workbench" replace />;
}

export default PrototypePage;
