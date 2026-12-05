import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { useAuth } from '../auth/useAuth';

export function ProfilePage() {
  const { user, profile, role, signOut } = useAuth();

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Owner Profile</h1>
        <p className="text-sm text-muted-text">
          Authenticated owner session details verified against <code>public.user_roles</code>.
        </p>
      </div>

      <div className="bg-soft-cream border border-hairline-border p-6 space-y-4 rounded-[4px]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase text-muted-text">Email</p>
            <p className="font-semibold text-dark-brown">{user?.email || profile?.email}</p>
          </div>
          <Badge tone="burgundy">{role || 'unknown'}</Badge>
        </div>

        <div>
          <p className="text-xs uppercase text-muted-text">Display Name</p>
          <p className="text-sm text-dark-brown">{profile?.full_name || 'Not set'}</p>
        </div>

        <div>
          <p className="text-xs uppercase text-muted-text">User ID</p>
          <p className="text-xs font-mono text-muted-text break-all">{user?.id}</p>
        </div>

        <div className="pt-2 border-t border-hairline-border">
          <Button variant="secondary" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}
