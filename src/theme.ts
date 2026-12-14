import { StyleSheet } from 'react-native';

export const color = {
  ink: '#202020',
  paper: '#f8f7f4',
  brown: '#a48768',
  olive: '#66745b',
  line: '#e7e3dd',
  muted: '#706d69',
};

export const states = {
  free: { label: 'Prosto', fill: '#dfe4d9', border: '#909987', ink: '#34402e' },
  busy: { label: 'Zasedeno', fill: '#eee2d5', border: '#b99472', ink: '#644c39' },
  over: { label: 'Preseženo', fill: '#edddda', border: '#b36a5e', ink: '#713e36' },
  exclusive: { label: 'Rezervirano', fill: '#dfdce3', border: '#786c82', ink: '#4e4555' },
};

export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.paper },
  column: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  card: {
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: color.line,
    gap: 12,
    boxShadow: '0 6px 20px #2c272109',
  },
  body: { fontFamily: 'DM', color: color.ink, fontSize: 15 },
  bold: { fontFamily: 'Bold', color: color.ink, fontSize: 13 },
  note: { fontFamily: 'DM', fontSize: 13, lineHeight: 19, color: color.muted },
  title: { fontFamily: 'Heading', fontSize: 27, letterSpacing: -1, color: color.ink },
  section: { fontFamily: 'Heading', fontSize: 20, letterSpacing: -0.6, color: color.ink },
  eyebrow: {
    fontFamily: 'Bold',
    textTransform: 'uppercase',
    fontSize: 10,
    letterSpacing: 1.4,
    marginBottom: 5,
    color: '#896949',
  },
  button: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.ink,
    padding: 12,
  },
  pressed: { opacity: 0.72, transform: [{ scale: 0.98 }] },
});
