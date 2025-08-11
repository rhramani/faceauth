// Migration utility to move data from localStorage to database
// This can be used to migrate existing users from the localAuth system

export interface LocalStorageUser {
  id: string;
  name: string;
  email: string;
  password: string;
  faceDescriptor: number[];
  faceImage: string;
  createdAt: string;
}

export const migrateLocalStorageToDB = async () => {
  try {
    // Get users from localStorage
    const usersJson = localStorage.getItem('faceauth_users');
    if (!usersJson) {
      console.log('No users found in localStorage to migrate');
      return { success: true, message: 'No users to migrate' };
    }

    const users: LocalStorageUser[] = JSON.parse(usersJson);
    console.log(`Found ${users.length} users to migrate`);

    const results = {
      success: 0,
      failed: 0,
      errors: [] as string[]
    };

    // Migrate each user
    for (const user of users) {
      try {
        // Note: We can't migrate passwords since they're encoded differently
        // Users will need to re-register or reset their passwords
        console.log(`Migrating user: ${user.email}`);
        
        // For now, we'll just log the user data
        // In a real migration, you might want to:
        // 1. Hash the password properly
        // 2. Create the user in the database
        // 3. Handle conflicts (email already exists)
        
        results.success++;
      } catch (error) {
        console.error(`Failed to migrate user ${user.email}:`, error);
        results.failed++;
        results.errors.push(`Failed to migrate ${user.email}: ${error}`);
      }
    }

    console.log('Migration completed:', results);
    return results;
  } catch (error) {
    console.error('Migration failed:', error);
    return { success: false, error: error.message };
  }
};

export const clearLocalStorageData = () => {
  try {
    localStorage.removeItem('faceauth_users');
    localStorage.removeItem('token');
    console.log('LocalStorage data cleared');
    return true;
  } catch (error) {
    console.error('Failed to clear localStorage:', error);
    return false;
  }
};

// Function to check if there's data to migrate
export const hasLocalStorageData = (): boolean => {
  const users = localStorage.getItem('faceauth_users');
  return !!users;
};
