import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Session, User } from '@supabase/supabase-js';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check active sessions and sets the user
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      // Presentation Mode: Always provide a mock session if no real session exists and we are in demo mode
      const isDemoMode = import.meta.env.VITE_USE_LIVE_SUPABASE !== 'true';
      
      if (!currentSession && isDemoMode) {
        const mockUser: User = {
          id: 'demo-user-id',
          email: 'student@polytechnic.bau.edu.jo',
          app_metadata: {},
          user_metadata: { full_name: 'مهندس زائر', username: 'demo_student' },
          aud: 'authenticated',
          created_at: new Date().toISOString(),
        };
        const mockSession: Session = {
          access_token: 'mock-token',
          token_type: 'bearer',
          expires_in: 3600,
          refresh_token: 'mock-refresh',
          user: mockUser,
        };
        setSession(mockSession);
        setUser(mockUser);
      } else {
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
      }
      
      // 3-Hour Auto-Logout Logic (only for real sessions)
      if (currentSession?.user) {
        const now = Date.now();
        const lastLoginTime = localStorage.getItem('last_login_timestamp');
        const THREE_HOURS = 3 * 60 * 60 * 1000;
        
        if (lastLoginTime && (now - parseInt(lastLoginTime)) > THREE_HOURS) {
          console.log("Session expired (3 hours). Auto-logging out.");
          supabase.auth.signOut();
          setSession(null);
          setUser(null);
          localStorage.removeItem('last_login_timestamp');
        } else if (!lastLoginTime) {
          localStorage.setItem('last_login_timestamp', now.toString());
        }
      }

      setLoading(false);
    });

    // Listen for changes on auth state
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (import.meta.env.VITE_USE_LIVE_SUPABASE !== 'true') {
        // In demo mode, we stay logged in as mock user unless explicitly signed out
        return;
      }
      setSession(newSession);
      setUser(newSession?.user ?? null);
      
      if (newSession?.user) {
        if (event === 'SIGNED_IN') {
          localStorage.setItem('last_login_timestamp', Date.now().toString());
        }
      } else {
        localStorage.removeItem('last_login_timestamp');
      }
      
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const value = {
    session,
    user,
    loading,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
