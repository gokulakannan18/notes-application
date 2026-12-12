const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const User = require("../models/User");

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    const rawCallback = process.env.GOOGLE_CALLBACK_URL || "";
    const useRelativeCallback = !rawCallback || (process.env.NODE_ENV === "production" && rawCallback.includes("localhost"));

    passport.use(
        new GoogleStrategy(
            {
                clientID: process.env.GOOGLE_CLIENT_ID,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                callbackURL: useRelativeCallback ? "/api/auth/google/callback" : rawCallback,
                proxy: true,
                scope: ["profile", "email"],
                passReqToCallback: false
            },
            async (accessToken, refreshToken, profile, done) => {
                try {
                    const email = profile.emails[0].value.toLowerCase();
                    const name = profile.displayName;

                    let user = await User.findOne({ email });

                    if (!user) {
                        user = await User.create({
                            name,
                            email,
                            password: null
                        });
                    }

                    if (user.isActive === false) {
                        return done(null, false, { reason: "disabled" });
                    }

                    return done(null, user);
                } catch (error) {
                    return done(error, null);
                }
            }
        )
    );
}

module.exports = passport;
