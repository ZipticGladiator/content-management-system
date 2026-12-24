export default function LinkedInIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect x="2" y="2" width="44" height="44" rx="8" fill="#0A66C2" />
      <path
        d="M12.4 19h5.2v16.8h-5.2V19zm2.6-8.3a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM20.9 19h5v2.3h.1c.7-1.3 2.4-2.7 4.9-2.7 5.3 0 6.2 3.5 6.2 7.9v9.3H32v-8.2c0-2 0-4.5-2.7-4.5-2.8 0-3.2 2.1-3.2 4.4v8.3h-5.2V19z"
        fill="#fff"
      />
    </svg>
  );
}
