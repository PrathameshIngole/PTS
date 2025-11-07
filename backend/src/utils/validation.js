const Joi = require('joi');
const mongoose = require('mongoose');

// Validation schemas
const schemas = {
  user: {
    register: Joi.object({
      name: Joi.string().required().min(2).max(50),
      email: Joi.string().required().email(),
      password: Joi.string().required().min(6),
      role: Joi.string().valid('student', 'guide', 'coordinator', 'admin').required(),
      department: Joi.string().allow(''),
      phone: Joi.string().allow('')
    }),
    login: Joi.object({
      email: Joi.string().required().email(),
      password: Joi.string().required()
    })
  },
  forumPost: {
    create: Joi.object({
      title: Joi.string().required().min(3).max(200),
      content: Joi.string().required().min(10),
      category: Joi.string().valid('general', 'help', 'feedback', 'announcement', 'discussion').required(),
      tags: Joi.array().items(Joi.string()).default([])
    }),
    update: Joi.object({
      title: Joi.string().min(3).max(200),
      content: Joi.string().min(10),
      category: Joi.string().valid('general', 'help', 'feedback', 'announcement', 'discussion'),
      tags: Joi.array().items(Joi.string())
    })
  },
  comment: {
    create: Joi.object({
      content: Joi.string().required().min(1).max(1000)
    }),
    update: Joi.object({
      content: Joi.string().required().min(1).max(1000)
    })
  }
};

// Validation middleware
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation Error',
        error: error.details[0].message
      });
    }
    next();
  };
};

// Validate MongoDB ObjectID
const validateObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

module.exports = {
  schemas,
  validate,
  validateObjectId
}; 