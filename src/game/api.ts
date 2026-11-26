import {
  AdminOverview,
  GlobalGameSettings,
  LeaderboardEntry,
  StudentProfile,
  ToolId,
} from './types';

async function apiRequest<T>(
  url: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(url, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : 'Request failed.');
  }
  return data as T;
}

export function fetchPublicInfo() {
  return apiRequest<{
    settings: GlobalGameSettings;
    leaderboard: LeaderboardEntry[];
    totalMissions: number;
  }>('/api/public/info');
}

export function loginAdmin(password: string) {
  return apiRequest<{
    token: string;
    user: { role: 'admin'; displayName: string; username: string };
  }>('/api/auth/admin/login', {
    method: 'POST',
    body: { password },
  });
}

// Passwordless, usernameless one-click Student Sign In
export function signInStudent(payload: { studentId?: string; displayName?: string } = {}) {
  return apiRequest<{
    token: string;
    student: StudentProfile;
    settings: GlobalGameSettings;
    leaderboard: LeaderboardEntry[];
  }>('/api/auth/student/signin', {
    method: 'POST',
    body: payload,
  });
}

export function fetchStudentProfile(token: string) {
  return apiRequest<{
    student: StudentProfile;
    settings: GlobalGameSettings;
    leaderboard: LeaderboardEntry[];
  }>('/api/student/profile', { token });
}

export function saveStudentProgress(
  token: string,
  payload: {
    levelId: number;
    stars: number;
    totalScore: number;
    elapsedSec: number;
    ghostCleared: boolean;
  }
) {
  return apiRequest<{
    student: StudentProfile;
    leaderboard: LeaderboardEntry[];
  }>('/api/student/progress', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function buyStudentTool(token: string, toolId: ToolId) {
  return apiRequest<{
    student: StudentProfile;
  }>('/api/student/shop/buy', {
    method: 'POST',
    token,
    body: { toolId },
  });
}

export function consumeStudentTool(token: string, toolId: ToolId) {
  return apiRequest<{
    student: StudentProfile;
  }>('/api/student/tools/use', {
    method: 'POST',
    token,
    body: { toolId },
  });
}

export function spendStudentRupees(token: string, amount: number) {
  return apiRequest<{
    student: StudentProfile;
  }>('/api/student/wallet/spend', {
    method: 'POST',
    token,
    body: { amount },
  });
}

export function fetchAdminOverview(token: string) {
  return apiRequest<AdminOverview>('/api/admin/overview', { token });
}

export function updateAdminSettings(
  token: string,
  settings: Partial<GlobalGameSettings>
) {
  return apiRequest<{ settings: GlobalGameSettings }>('/api/admin/settings', {
    method: 'PATCH',
    token,
    body: settings,
  });
}

export function adminBulkStudentsAction(
  token: string,
  action: 'unlock_all' | 'reset_all'
) {
  return apiRequest<{ ok: boolean }>('/api/admin/students/bulk', {
    method: 'POST',
    token,
    body: { action },
  });
}

export function adminUnlockStudent(
  token: string,
  studentId: string,
  payload: { unlockUpTo?: number; resetProgress?: boolean }
) {
  return apiRequest<{ student: StudentProfile }>(
    `/api/admin/students/${encodeURIComponent(studentId)}/unlock`,
    {
      method: 'POST',
      token,
      body: payload,
    }
  );
}

export function adminDeleteStudent(token: string, studentId: string) {
  return apiRequest<{ ok: boolean }>(
    `/api/admin/students/${encodeURIComponent(studentId)}`,
    {
      method: 'DELETE',
      token,
    }
  );
}

export function adminUpdatePassword(token: string, newPassword: string) {
  return apiRequest<{ ok: boolean }>('/api/admin/password', {
    method: 'POST',
    token,
    body: { newPassword },
  });
}
