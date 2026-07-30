const userRepository = require('../repositories/user.repository');
const { hashPassword, comparePassword } = require('../utils/password');
const { generateToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');

class AuthService {
  async register(data) {
    const { email, nim, password } = data;

    // check if email exists
    const existingEmail = await userRepository.findByEmail(email);
    if (existingEmail) {
      throw new ApiError(409, 'Email is already registered.', 'EMAIL_ALREADY_REGISTERED', [
        { field: 'email', message: 'Email is already registered.' }
      ]);
    }

    // check if nim exists
    const existingNim = await userRepository.findByNim(nim);
    if (existingNim) {
      throw new ApiError(409, 'NIM is already registered.', 'NIM_ALREADY_REGISTERED', [
        { field: 'nim', message: 'NIM is already registered.' }
      ]);
    }

    // hash password
    const passwordHash = await hashPassword(password);

    // create user
    const newUser = await userRepository.create({
      ...data,
      passwordHash,
      role: 'APPLICANT' // set default role
    });

    return newUser;
  }

  async login(email, password) {
    const user = await userRepository.findByEmail(email);
  
    if (!user) {
      console.log('[DEBUG] Login failed: User not found for email:', email);
      throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }
  
    if (!user.is_active) {
      console.log('[DEBUG] Login failed: User account inactive:', user.id);
      throw new ApiError(403, 'User account is inactive.', 'FORBIDDEN');
    }
  
    // Check if property name matches your DB schema (passwordHash vs password_hash)
    const hashToCompare = user.password_hash || user.passwordHash;
    
    if (!hashToCompare) {
      console.log('[DEBUG] Login failed: No password hash property on user object!', user);
    }
  
    const isPasswordValid = await comparePassword(password, hashToCompare);
  
    if (!isPasswordValid) {
      console.log('[DEBUG] Login failed: Password comparison returned false');
      throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }
  
    const token = generateToken(user.id, user.role);
    return { token };
  }

  async getMe(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found.', 'RESOURCE_NOT_FOUND');
    }
    return user;
  }
}

module.exports = new AuthService();
