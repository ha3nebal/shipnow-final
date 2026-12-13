
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as JwtStrategy, ExtractJwt } from "passport-jwt";

import usersRepository from "../repositories/users.repository.js";
import { comparePassword } from "../utils/hash.js";
import { config } from "./index.js";

import { UnauthorizedError } from "../utils/errors.js";

// Estrategia LOCAL: verifica email y contraseña.
passport.use(
  "local",
  new LocalStrategy(
    {
      usernameField: "email",
      passwordField: "password",
      session: false
    },
    async (email, password, done) => {
      try {
        const user = await usersRepository.findByEmail(email, {
          includePassword: true
        });

        if (!user || !user.active) {
          return done(null, false, {
            message: "Credenciales incorrectas"
          });
        }

        const validPassword = await comparePassword(
          password,
          user.password
        );

        if (!validPassword) {
          return done(null, false, {
            message: "Credenciales incorrectas"
          });
        }

        const { password: omittedPassword, ...safeUser } = user;

        return done(null, safeUser);
      } catch (error) {
        return done(error);
      }
    }
  )
);

// Estrategia JWT: verifica el token recibido.
passport.use(
  "jwt",
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req) => req?.cookies?.token || null,
        ExtractJwt.fromAuthHeaderAsBearerToken()
      ]),
      secretOrKey: config.jwtSecret
    },
    async (payload, done) => {
      try {
        const user = await usersRepository.findById(payload.sub);

        if (!user || !user.active) {
          return done(null, false);
        }

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }
  )
);

export default passport;
