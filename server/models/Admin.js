const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const adminSchema = new mongoose.Schema(
	{
		username: {
			type: String,
			required: true,
			trim: true,
			unique: true,
		},
		password: {
			type: String,
			required: true,
			minlength: 8,
			select: false,
		},
	},
	{
		versionKey: false,
	}
);

adminSchema.pre('save', async function hashPassword() {
	if (!this.isModified('password')) {
		return;
	}

	this.password = await bcrypt.hash(this.password, 10);
});

adminSchema.methods.comparePassword = function comparePassword(password) {
	return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model('Admin', adminSchema);