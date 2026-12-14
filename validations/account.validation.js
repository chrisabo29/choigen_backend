const Joi = require('joi');

const email = Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(150);
const fullName = Joi.string().trim().min(1).max(100);
const existingPassword = Joi.string().min(1).max(72, 'utf8');
const newPassword = Joi.string().min(8).max(72, 'utf8');
const otp = Joi.string().pattern(/^[0-9]{6}$/).strict();
const token = Joi.string().pattern(/^[A-Za-z0-9_-]{43}$/).strict();
const id = Joi.string().pattern(/^[1-9][0-9]{0,18}$/).custom((value, helpers) => {
    return BigInt(value) <= 9223372036854775807n ? value : helpers.error('any.invalid');
});

module.exports = {
    register: Joi.object({ full_name: fullName.required(), email: email.required(), password: newPassword.required() }),
    verifyRegistration: Joi.object({
        email: email.required(),
        otp: otp.required(),
        registrationToken: token.required()
    }),
    verifyOtp: Joi.object({ email: email.required(), otp: otp.required() }),
    login: Joi.object({
        email: email.required(),
        password: existingPassword.required(),
        rememberMe: Joi.boolean().strict().default(false)
    }),
    forgotPassword: Joi.object({ email: email.required() }),
    resetPassword: Joi.object({ resetToken: token.required(), newPassword: newPassword.required() }),
    changePassword: Joi.object({
        currentPassword: existingPassword.required(),
        newPassword: newPassword.invalid(Joi.ref('currentPassword')).required()
    }),
    updateProfile: Joi.object({ full_name: fullName.required() }),
    userId: Joi.object({ id: id.required() })
};
