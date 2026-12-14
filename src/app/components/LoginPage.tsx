import { useState, type FormEvent } from 'react';
import { Loader2, Store } from 'lucide-react';
import logo from 'figma:asset/f894e6d7b4271774328b675bb62cb5fbe53602b3.png';
import { supabase } from '../../lib/supabaseClient';
import { DEFAULT_BRANCH_ID, retailBranches } from '../data/mockData';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { DemoHint } from './DemoHint';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';

export type AuthMode = 'supabase' | 'demo';

interface LoginPageProps {
  authMode: AuthMode | null;
  onAuthenticated: (mode: AuthMode) => void;
  onStartShift: (branchId: string, code: string) => string | null;
}

export function LoginPage({
  authMode,
  onAuthenticated,
  onStartShift,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState(DEFAULT_BRANCH_ID);
  const [branchCode, setBranchCode] = useState('');
  const [branchError, setBranchError] = useState<string | null>(null);

  const handleAuth = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setAuthError(null);

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name,
              role: 'Cashier',
            },
          },
        });
        if (error) throw error;
        setIsSignUp(false);
        setAuthError('Account created. Sign in to continue.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onAuthenticated('supabase');
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartShift = (event: FormEvent) => {
    event.preventDefault();
    const error = onStartShift(selectedBranchId, branchCode);
    setBranchError(error);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted p-4">
      <div className="w-full max-w-md rounded-xl border bg-background p-8 shadow-lg">
        <div className="mb-8 flex flex-col items-center text-center">
          <img src={logo} alt="DGLand Logo" className="mb-4 h-16 w-16 object-contain" />
          <div className="text-2xl font-semibold text-foreground">DGLand</div>
          <div className="mt-1 text-sm text-muted-foreground">
            {authMode ? 'Confirm your working location to start the shift.' : 'Sign in to continue.'}
          </div>
        </div>

        {authMode ? (
          <form onSubmit={handleStartShift} className="space-y-4">
            <div>
              <Label htmlFor="working-branch">Working branch</Label>
              <Select
                value={selectedBranchId}
                onValueChange={(value) => {
                  setSelectedBranchId(value);
                  setBranchError(null);
                }}
              >
                <SelectTrigger id="working-branch" className="mt-2">
                  <SelectValue placeholder="Select a retail branch" />
                </SelectTrigger>
                <SelectContent>
                  {retailBranches.map((branch) => (
                    <SelectItem
                      key={branch.id}
                      value={branch.id}
                      disabled={!branch.code}
                    >
                      {branch.name}
                      {!branch.code ? ' — demo code unavailable' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="branch-code">Branch code</Label>
              <Input
                id="branch-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={branchCode}
                onChange={(event) => {
                  setBranchCode(event.target.value);
                  setBranchError(null);
                }}
                placeholder="Enter branch code"
                className="mt-2 font-mono"
              />
              <DemoHint label="Tehran Branch code" value="650" className="mt-2" />
            </div>

            {branchError ? (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                {branchError}
              </div>
            ) : null}

            <Button
              type="submit"
              disabled={!selectedBranchId || !branchCode.trim()}
              className="w-full"
            >
              <Store className="size-4" />
              Start Shift
            </Button>

            <div className="text-xs text-muted-foreground">
              Prototype validation only. Production authorization must verify branch access on a
              trusted server.
            </div>
          </form>
        ) : (
          <>
            <form onSubmit={handleAuth} className="space-y-4">
              {isSignUp ? (
                <div>
                  <Label htmlFor="full-name">Full name</Label>
                  <Input
                    id="full-name"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Ali Ahmadi"
                    className="mt-2"
                  />
                </div>
              ) : null}

              <div>
                <Label htmlFor="login-email">Email address</Label>
                <Input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="login-password">Password</Label>
                <Input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  className="mt-2"
                />
              </div>

              {authError ? (
                <div className="rounded-lg border bg-muted p-3 text-sm text-foreground">
                  {authError}
                </div>
              ) : null}

              <Button type="submit" disabled={loading} className="w-full">
                {loading ? <Loader2 className="size-4 animate-spin" /> : null}
                {isSignUp ? 'Create Account' : 'Sign In'}
              </Button>
            </form>

            <div className="mt-4 grid gap-2">
              <Button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  onAuthenticated('demo');
                }}
                className="bg-[#FC4646] font-semibold text-white shadow-sm hover:bg-[#DC2626]"
              >
                Continue with Demo Login
              </Button>
              <Button
                type="button"
                variant="link"
                onClick={() => {
                  setIsSignUp((current) => !current);
                  setAuthError(null);
                }}
              >
                {isSignUp ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
