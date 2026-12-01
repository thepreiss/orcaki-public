import { RouterProvider } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router } from './routes/router';
import { useAuthListener } from './features/auth/useAuth';
import { ToastContainer } from './components/ui/ToastContainer';

// Criação do client do React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false, // Evita requests desnecessários ao Firebase
      staleTime: 1000 * 60 * 5, // 5 minutos de cache em disco
    },
  },
});

function AppWrapper() {
  // Inicializa o listener reativo do Firebase Auth no componente principal
  useAuthListener();
  
  return (
    <>
      <RouterProvider router={router} />
      <ToastContainer />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppWrapper />
    </QueryClientProvider>
  );
}

export default App;
