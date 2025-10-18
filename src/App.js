import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ref, onValue, push } from 'firebase/database';
import { database } from './firebase';
import { format, parseISO, addDays } from 'date-fns';
import './App.css';

function App() {
  const [userName, setUserName] = useState('');
  const [selectedDates, setSelectedDates] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [commonDates, setCommonDates] = useState([]);
  const [showDateSelector, setShowDateSelector] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Date range: 20-10-2025 to 30-11-2025
  const startDate = new Date('2025-10-20');
  const endDate = new Date('2025-11-30');

  // Generate all dates in range
  const generateDateRange = () => {
    const dates = [];
    let currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      dates.push(new Date(currentDate));
      currentDate = addDays(currentDate, 1);
    }
    return dates;
  };

  const allDates = generateDateRange();

  // Calculate common dates
  useEffect(() => {
    if (allUsers.length === 0) {
      setCommonDates([]);
      return;
    }

    const userDateSets = allUsers
      .filter(user => user && user.selectedDates && Array.isArray(user.selectedDates))
      .map(user => 
        new Set(user.selectedDates.map(date => format(parseISO(date), 'yyyy-MM-dd')))
      );

    if (userDateSets.length === 0) {
      setCommonDates([]);
      return;
    }

    // Find intersection of all date sets
    const firstSet = userDateSets[0];
    const commonDateSet = new Set();
    
    for (const date of firstSet) {
      if (userDateSets.every(set => set.has(date))) {
        commonDateSet.add(date);
      }
    }

    setCommonDates(Array.from(commonDateSet).sort());
  }, [allUsers]);

  // Load users from Firebase
  useEffect(() => {
    const usersRef = ref(database, 'users_party');
    onValue(usersRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const usersArray = Object.values(data);
        setAllUsers(usersArray);
      } else {
        setAllUsers([]);
      }
    });
  }, []);

  const handleNameSubmit = (e) => {
    e.preventDefault();
    if (userName.trim()) {
      setShowDateSelector(true);
    }
  };

  const toggleDate = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    setSelectedDates(prev => 
      prev.includes(dateStr) 
        ? prev.filter(d => d !== dateStr)
        : [...prev, dateStr]
    );
  };

  const handleDateSubmit = async () => {
    if (selectedDates.length === 0) {
      alert('Please select at least one date!');
      return;
    }

    setIsLoading(true);
    try {
      const userData = {
        name: userName,
        selectedDates: selectedDates,
        timestamp: new Date().toISOString()
      };

      const usersRef = ref(database, 'users_party');
      await push(usersRef, userData);
      
      // Reset form
      setUserName('');
      setSelectedDates([]);
      setShowDateSelector(false);
    } catch (error) {
      console.error('Error saving data:', error);
      alert('Error saving your selection. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const resetApp = () => {
    setUserName('');
    setSelectedDates([]);
    setShowDateSelector(false);
  };

  return (
    <div className="app">
      <motion.div 
        className="container"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <motion.h1 
          className="title"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
        >
          🎉 Party Date Selector
        </motion.h1>

        <AnimatePresence mode="wait">
          {!showDateSelector ? (
            <motion.div
              key="name-form"
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              transition={{ duration: 0.4 }}
              className="form-container"
            >
              <form onSubmit={handleNameSubmit} className="name-form">
                <motion.div 
                  className="input-group"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                >
                  <label htmlFor="userName">What's your name?</label>
                  <input
                    id="userName"
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="Enter your name"
                    required
                    className="name-input"
                  />
                </motion.div>
                <motion.button
                  type="submit"
                  className="submit-btn"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.5 }}
                >
                  Let's Go! 🚀
                </motion.button>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="date-selector"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.4 }}
              className="date-selector-container"
            >
              <div className="date-selector-header">
                <h2>Hi {userName}! 👋</h2>
                <p>Select all the dates you're available for the party:</p>
                <p className="date-range">October 20, 2025 - November 30, 2025</p>
              </div>

              <div className="calendar-grid">
                {allDates.map((date, index) => {
                  const dateStr = format(date, 'yyyy-MM-dd');
                  const isSelected = selectedDates.includes(dateStr);
                  const isCommon = commonDates.includes(dateStr);
                  
                  return (
                    <motion.button
                      key={dateStr}
                      className={`date-cell ${isSelected ? 'selected' : ''} ${isCommon ? 'common' : ''}`}
                      onClick={() => toggleDate(date)}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.01, duration: 0.3 }}
                    >
                      <span className="date-number">{format(date, 'd')}</span>
                      <span className="date-month">{format(date, 'MMM')}</span>
                      {isCommon && <span className="common-indicator">⭐</span>}
                    </motion.button>
                  );
                })}
              </div>

              <div className="selected-count">
                <span>Selected: {selectedDates.length} dates</span>
              </div>

              <div className="button-group">
                <motion.button
                  onClick={resetApp}
                  className="back-btn"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  ← Back
                </motion.button>
                <motion.button
                  onClick={handleDateSubmit}
                  disabled={isLoading}
                  className="submit-dates-btn"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {isLoading ? 'Saving...' : 'Submit My Dates ✨'}
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Common Dates Display */}
        {commonDates.length > 0 && (
          <motion.div
            className="common-dates-section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
          >
            <h3>🎯 Perfect Party Dates</h3>
            <p>Dates that work for everyone:</p>
            <div className="common-dates-grid">
              {commonDates.map((dateStr, index) => (
                <motion.div
                  key={dateStr}
                  className="common-date-card"
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.4 }}
                >
                  {format(parseISO(dateStr), 'MMM d, yyyy')}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* All Users Display */}
        {allUsers.length > 0 && (
          <motion.div
            className="users-section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.6 }}
          >
            <h3>👥 Everyone's Selections</h3>
            <div className="users-grid">
              {allUsers.map((user, index) => (
                <motion.div
                  key={index}
                  className="user-card"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.4 }}
                >
                  <h4>{user.name}</h4>
                  <p>{user.selectedDates ? user.selectedDates.length : 0} dates selected</p>
                  <div className="user-dates">
                    {user.selectedDates && user.selectedDates.length > 0 ? (
                      <>
                        {user.selectedDates.slice(0, 3).map(dateStr => (
                          <span key={dateStr} className="user-date-tag">
                            {format(parseISO(dateStr), 'MMM d')}
                          </span>
                        ))}
                        {user.selectedDates.length > 3 && (
                          <span className="more-dates">+{user.selectedDates.length - 3} more</span>
                        )}
                      </>
                    ) : (
                      <span className="no-dates">No dates selected</span>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

export default App;
