import { useState } from 'react';
import type { UserProfile } from '../types';

export interface UseProfileReturn {
  profile: UserProfile;
  addresses: string[];
  setName: (name: string) => void;
  setPhone: (phone: string) => void;
  addAddress: (addr: string) => void;
  removeAddress: (idx: number) => string | null;
}

/**
 * Manages user profile (name, phone) and delivery addresses.
 */
export default function useProfile(): UseProfileReturn {
  const [profile, setProfile] = useState<UserProfile>({ name: '', phone: '' });
  const [addresses, setAddresses] = useState<string[]>([]);

  const setName = (name: string): void =>
    setProfile((prev) => ({ ...prev, name }));

  const setPhone = (phone: string): void =>
    setProfile((prev) => ({ ...prev, phone }));

  const addAddress = (addr: string): void =>
    setAddresses((prev) => [...prev, addr]);

  const removeAddress = (idx: number): string | null => {
    if (idx < 0 || idx >= addresses.length) return null;
    const removed = addresses[idx]!;
    setAddresses((prev) => prev.filter((_, i) => i !== idx));
    return removed;
  };

  return {
    profile,
    addresses,
    setName,
    setPhone,
    addAddress,
    removeAddress,
  };
}
