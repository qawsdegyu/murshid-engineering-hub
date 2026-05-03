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
      
      // Daily Auto-Logout Logic
      if (session?.user) {
        const today = new Date().toISOString().split('T')[0];
        const lastLoginDate = localStorage.getItem('last_login_date');
        
        if (lastLoginDate && lastLoginDate !== today) {
          // It's a new day, sign out the user
          console.log("New day detected. Auto-logging out for a fresh session.");
          supabase.auth.signOut();
          setSession(null);
          setUser(null);
          localStorage.removeItem('last_login_date');
        } else {
          // Update the last login date to today
          localStorage.setItem('last_login_date', today);
        }
      }

      setLoading(false);
    });

    // Listen for changes on auth state (logged in, signed out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        const today = new Date().toISOString().split('T')[0];
        localStorage.setItem('last_login_date', today);
      } else {
        localStorage.removeItem('last_login_date');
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
