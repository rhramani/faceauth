import React, { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Info, AlertTriangle, CheckCircle } from 'lucide-react';
import { hasLocalStorageData, clearLocalStorageData } from '@/lib/migrateToDB';

const MigrationBanner: React.FC = () => {
  const [showBanner, setShowBanner] = useState(hasLocalStorageData());
  const [isClearing, setIsClearing] = useState(false);
  const [cleared, setCleared] = useState(false);

  const handleClearData = async () => {
    setIsClearing(true);
    try {
      const success = clearLocalStorageData();
      if (success) {
        setCleared(true);
        setTimeout(() => setShowBanner(false), 3000);
      }
    } catch (error) {
      console.error('Failed to clear data:', error);
    } finally {
      setIsClearing(false);
    }
  };

  if (!showBanner) return null;

  if (cleared) {
    return (
      <Alert className="border-green-200 bg-green-50 mb-4">
        <CheckCircle className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-green-800">
          Local storage data cleared successfully. You can now register new users in the database.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert className="border-yellow-200 bg-yellow-50 mb-4">
      <AlertTriangle className="h-4 w-4 text-yellow-600" />
      <AlertDescription className="text-yellow-800">
        <div className="flex items-center justify-between">
          <div>
            <strong>Migration Notice:</strong> We've moved from local storage to a secure database. 
            Any existing user data in your browser needs to be cleared. 
            <br />
            <span className="text-sm">
              Note: Users will need to re-register as passwords cannot be migrated securely.
            </span>
          </div>
          <Button
            onClick={handleClearData}
            disabled={isClearing}
            variant="outline"
            size="sm"
            className="ml-4"
          >
            {isClearing ? 'Clearing...' : 'Clear Old Data'}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
};

export default MigrationBanner;
