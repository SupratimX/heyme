export function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();

  if (hour >= 5 && hour < 12) {
    return {
      bucket: 'morning',
      label: 'MORNING',
      message: 'good morning, sleepyhead.',
      sub: 'warming up the turntable for your day',
      gradient: 'radial-gradient(circle at 25% 20%, #FFBE76 0%, #F0932B 32%, #D40D1E 85%)',
      textColor: '#F8F1E1',
      stars: false
    };
  }

  if (hour >= 12 && hour < 17) {
    return {
      bucket: 'afternoon',
      label: 'AFTERNOON',
      message: 'hope your day is treating you gently.',
      sub: 'take a quiet minute between things',
      gradient: 'radial-gradient(circle at 75% 15%, #F9CA24 0%, #E07A5F 42%, #9B111E 92%)',
      textColor: '#F8F1E1',
      stars: false
    };
  }

  if (hour >= 17 && hour < 22) {
    return {
      bucket: 'evening',
      label: 'EVENING',
      message: 'slow down for a second, you made it through today.',
      sub: 'golden hour fading into your playlist',
      gradient: 'radial-gradient(circle at 50% 80%, #E17055 0%, #8C1D2C 45%, #160A14 96%)',
      textColor: '#F8F1E1',
      stars: false
    };
  }

  return {
    bucket: 'night',
    label: 'LATE NIGHT',
    message: 'still awake? put your headphones on.',
    sub: 'keeping you company while the city sleeps',
    gradient: 'radial-gradient(circle at 50% 15%, #1A1A2E 0%, #0B0B12 55%, #050507 100%)',
    textColor: '#F5F5F7',
    stars: true
  };
}
