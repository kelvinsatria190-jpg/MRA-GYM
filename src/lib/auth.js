
import { supabase } from './supabase';

export async function registerUser({ name, email, password }) {
  const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
          password,
              options: {
                    data: {
                            display_name: name.trim(),
                                  },
                                      },
                                        });

                                          if (error) throw error;

                                            return data;
                                            }

                                            export async function loginUser({ email, password }) {
                                              const { data, error } = await supabase.auth.signInWithPassword({
                                                  email: email.trim().toLowerCase(),
                                                      password,
                                                        });

                                                          if (error) throw error;

                                                            return data;
                                                            }

                                                            export async function logoutUser() {
                                                              const { error } = await supabase.auth.signOut();

                                                                if (error) throw error;
                                                                }

                                                                export async function getCurrentUser() {
                                                                  const { data, error } = await supabase.auth.getUser();

                                                                    if (error) throw error;

                                                                      return data.user;
                                                                      }
                                                                      