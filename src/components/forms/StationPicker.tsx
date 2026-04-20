import { useMemo, useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { MapPin, X } from 'lucide-react-native';
import { useStations } from '@/hooks/useStations';
import type { Station } from '@/types/database';

interface StationPickerProps {
  label: string;
  placeholder?: string;
  value: Station | null;
  onChange: (station: Station | null) => void;
}

export function StationPicker({ label, placeholder = 'Search stations…', value, onChange }: StationPickerProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const { data: stations = [], isLoading } = useStations();

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return stations
      .filter((s) => s.name.toLowerCase().includes(q))
      .slice(0, 8);
  }, [stations, query]);

  // Show dropdown only while focused and typing, and not after a pick.
  const showDropdown = focused && query.length >= 1 && !value;

  if (value) {
    return (
      <View className="w-full gap-1.5">
        <Text className="text-dark font-medium text-sm">{label}</Text>
        <Pressable
          onPress={() => {
            onChange(null);
            setQuery('');
          }}
          accessibilityRole="button"
          accessibilityLabel={`Clear ${label}`}
          className="flex-row items-center bg-primary-light border border-primary/30 rounded-2xl px-4 py-3.5"
          style={{ minHeight: 52 }}
        >
          <MapPin color="#00A54F" size={18} />
          <Text className="flex-1 text-dark font-semibold ml-2">{value.name}</Text>
          <X color="#9CA3AF" size={18} />
        </Pressable>
      </View>
    );
  }

  return (
    <View className="w-full gap-1.5">
      <Text className="text-dark font-medium text-sm">{label}</Text>
      <View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 120)}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          autoCapitalize="words"
          autoCorrect={false}
          className="w-full bg-white border border-black/10 rounded-2xl px-4 py-3.5 text-base text-dark"
          style={{ minHeight: 52 }}
        />

        {showDropdown && (
          <View
            className="absolute top-[56px] left-0 right-0 bg-white rounded-2xl border border-black/10 z-10 overflow-hidden"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.08,
              shadowRadius: 16,
              elevation: 6,
            }}
          >
            {isLoading ? (
              <Text className="p-3 text-black/60">Loading stations…</Text>
            ) : matches.length === 0 ? (
              <Text className="p-3 text-black/60">No matches for "{query}"</Text>
            ) : (
              matches.map((s, i) => (
                <Pressable
                  key={s.id}
                  onPress={() => {
                    onChange(s);
                    setQuery(s.name);
                  }}
                  className="flex-row items-center gap-2 px-4 py-3 active:bg-primary-light"
                  style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: 'rgba(0,0,0,0.05)' }}
                >
                  <MapPin color="#9CA3AF" size={16} />
                  <View className="flex-1">
                    <Text className="text-dark font-medium">{s.name}</Text>
                    {s.zone ? (
                      <Text className="text-black/50 text-xs">Zone {s.zone}</Text>
                    ) : null}
                  </View>
                </Pressable>
              ))
            )}
          </View>
        )}
      </View>
    </View>
  );
}
