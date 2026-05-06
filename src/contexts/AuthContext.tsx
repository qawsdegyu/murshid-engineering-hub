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
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      // 3-Hour Auto-Logout Logic
      if (session?.user) {
        const now = Date.now();
        const lastLoginTime = localStorage.getItem('last_login_timestamp');
        const THREE_HOURS = 3 * 60 * 60 * 1000;
        
        if (lastLoginTime && (now - parseInt(lastLoginTime)) > THREE_HOURS) {
          // Session expired, sign out the user
          console.log("Session expired (3 hours). Auto-logging out.");
          supabase.auth.signOut();
          setSession(null);
          setUser(null);
          localStorage.removeItem('last_login_timestamp');
        } else if (!lastLoginTime) {
          // Set initial timestamp if missing
          localStorage.setItem('last_login_timestamp', now.toString());
        }
      }

      setLoading(false);
    });

    // Listen for changes on auth state (logged in, signed out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        // If it's a new sign in, update the timestamp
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
