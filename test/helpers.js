// Fake of the Qobuz web API: no test ever touches the network.
export function fakeQobuz({
  plan = 'Studio Premier',
  tracks = 12,
  albums = 5,
  artists = 3,
  playlists = 2,
  status = 200,
} = {}) {
  const calls = [];
  const fetchImpl = async (url) => {
    const path = url.pathname.replace('/api.json/0.2/', '');
    calls.push(path);
    if (status !== 200) {
      return { ok: false, status, json: async () => ({}) };
    }
    const bodies = {
      'user/login': {
        user_auth_token: 'token-123',
        user: { display_name: 'Ada', credential: plan ? { label: plan } : {} },
      },
      'favorite/getUserFavorites': {
        [url.searchParams.get('type')]: {
          total: { tracks, albums, artists }[url.searchParams.get('type')],
        },
      },
      'playlist/getUserPlaylists': { playlists: { total: playlists } },
    };
    return { ok: true, status: 200, json: async () => bodies[path] };
  };
  return { fetchImpl, calls };
}

export const CREDENTIALS = { app_id: '123', username: 'ada@example.com', password: 'secret' };
