import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Enter a valid email address"],
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    mobile: {
      type: String,
      trim: true,
      default: "",
    },
    
    country: {
      type: String,
      trim: true,
      default: "",
    },
    
    address: {
      type: String,
      trim: true,
      default: "",
    },
  },
  
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;