import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './layout/AppShell';
import { RoleGuard } from './layout/RoleGuard';
import { Login } from './pages/Login';
import { AlunoHome } from './pages/aluno/Home';
import { AlunoAgendar } from './pages/aluno/Agendar';
import { AlunoConfirmar } from './pages/aluno/Confirmar';
import { AlunoHistorico } from './pages/aluno/Historico';
import { AlunoSobre } from './pages/aluno/Sobre';
import { TrainerHome } from './pages/trainer/Home';
import { TrainerAgenda } from './pages/trainer/Agenda';
import { TrainerSessao } from './pages/trainer/Sessao';
import { TrainerDisponibilidade } from './pages/trainer/Disponibilidade';
import { TrainerPerfil } from './pages/trainer/Perfil';
import { AdminHome } from './pages/admin/Home';
import { AdminConfiguracao } from './pages/admin/Configuracao';
import { AdminPlanos } from './pages/admin/Planos';
import { AdminTrainers } from './pages/admin/Trainers';
import { AdminAlunos } from './pages/admin/Alunos';
import { AdminAlunoDetalhe } from './pages/admin/AlunoDetalhe';
import { AdminCreditosExpirados } from './pages/admin/CreditosExpirados';
import { AdminTrainerAgenda } from './pages/admin/TrainerAgenda';
import { AdminTrainerSessao } from './pages/admin/TrainerSessao';
import { AgendarAluno } from './pages/AgendarAluno';
import { AgendarAlunoConfirmar } from './pages/AgendarAlunoConfirmar';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<AppShell />}>
          {/* Aluno */}
          <Route
            path="/aluno"
            element={
              <RoleGuard role="student">
                <AlunoHome />
              </RoleGuard>
            }
          />
          <Route
            path="/aluno/agendar"
            element={
              <RoleGuard role="student">
                <AlunoAgendar />
              </RoleGuard>
            }
          />
          <Route
            path="/aluno/agendar/confirmar"
            element={
              <RoleGuard role="student">
                <AlunoConfirmar />
              </RoleGuard>
            }
          />
          <Route
            path="/aluno/historico"
            element={
              <RoleGuard role="student">
                <AlunoHistorico />
              </RoleGuard>
            }
          />
          <Route
            path="/aluno/sobre"
            element={
              <RoleGuard role="student">
                <AlunoSobre />
              </RoleGuard>
            }
          />

          {/* Trainer */}
          <Route
            path="/trainer"
            element={
              <RoleGuard role="trainer">
                <TrainerHome />
              </RoleGuard>
            }
          />
          <Route
            path="/trainer/agenda"
            element={
              <RoleGuard role="trainer">
                <TrainerAgenda />
              </RoleGuard>
            }
          />
          <Route
            path="/trainer/sessao"
            element={
              <RoleGuard role="trainer">
                <TrainerSessao />
              </RoleGuard>
            }
          />
          <Route
            path="/trainer/disponibilidade"
            element={
              <RoleGuard role="trainer">
                <TrainerDisponibilidade />
              </RoleGuard>
            }
          />
          <Route
            path="/trainer/perfil"
            element={
              <RoleGuard role="trainer">
                <TrainerPerfil />
              </RoleGuard>
            }
          />
          <Route
            path="/trainer/agendar-aluno"
            element={
              <RoleGuard role="trainer">
                <AgendarAluno />
              </RoleGuard>
            }
          />
          <Route
            path="/trainer/agendar-aluno/confirmar"
            element={
              <RoleGuard role="trainer">
                <AgendarAlunoConfirmar />
              </RoleGuard>
            }
          />

          {/* Admin */}
          <Route
            path="/admin"
            element={
              <RoleGuard role="admin">
                <AdminHome />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/alunos"
            element={
              <RoleGuard role="admin">
                <AdminAlunos />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/alunos/creditos-expirados"
            element={
              <RoleGuard role="admin">
                <AdminCreditosExpirados />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/alunos/:id"
            element={
              <RoleGuard role="admin">
                <AdminAlunoDetalhe />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/trainers"
            element={
              <RoleGuard role="admin">
                <AdminTrainers />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/trainer/:id"
            element={
              <RoleGuard role="admin">
                <AdminTrainerAgenda />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/trainer/:id/sessao"
            element={
              <RoleGuard role="admin">
                <AdminTrainerSessao />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/planos"
            element={
              <RoleGuard role="admin">
                <AdminPlanos />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/configuracao"
            element={
              <RoleGuard role="admin">
                <AdminConfiguracao />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/agendar-aluno"
            element={
              <RoleGuard role="admin">
                <AgendarAluno />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/agendar-aluno/confirmar"
            element={
              <RoleGuard role="admin">
                <AgendarAlunoConfirmar />
              </RoleGuard>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
