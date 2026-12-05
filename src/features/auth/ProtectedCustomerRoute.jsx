import { Navigate, useLocation } from 'react-router-dom';
import { LoadingState } from '../../components/DataState';
import { useAuth } from './useAuth';

export function ProtectedCustomerRoute({ children }) {
  const location = useLocation();
  const { loading, user } = useAuth();

  if (loading) {
    return (
      <div className="rosevia-container py-12">
        <LoadingState label="Checking your account session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
