import session from 'express-session';

const isProd = process.env.NODE_ENV === 'production'


const createSession = session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: isProd, sameSite: 'lax', maxAge: 60 * 60 * 1000 }
})



export default createSession;