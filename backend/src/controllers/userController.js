exports.getUserById = async (req, res) => {
  try {
    const userId = req.params.id;
    
    console.log(`Fetching user with ID: ${userId}`);
    
    // Find user by ID with complete information
    const user = await User.findById(userId).select('-password');
    
    if (!user) {
      console.log(`User not found with ID: ${userId}`);
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    console.log(`Found user:`, JSON.stringify(user));
    
    // Add additional fields for better client-side display
    const userToReturn = user.toObject();
    
    // Generate a readable class name if class is a number
    if (typeof userToReturn.class === 'number') {
      const classNames = {
        1: 'First Year',
        2: 'Second Year',
        3: 'Third Year',
        4: 'Fourth Year'
      };
      userToReturn.className = classNames[userToReturn.class] || `Year ${userToReturn.class}`;
    } else if (!userToReturn.class) {
      // If no class is set, set a default value
      userToReturn.class = 1; // Default to First Year
      userToReturn.className = 'First Year';
    }
    
    res.status(200).json({
      success: true,
      data: userToReturn
    });
  } catch (error) {
    console.error('Error fetching user by ID:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user',
      error: error.message
    });
  }
}; 