import React from 'react';
import ConversationForm, { ConversationData } from './components/ConversationForm';

function App() {
  const handleFormSubmit = (data: ConversationData) => {
    console.log('Form submitted:', data);
    // call the API
  };

  return (
    <div className="min-h-screen bg-primary py-8">
      <ConversationForm onSubmit={handleFormSubmit} />
    </div>
  );
}

export default App;
