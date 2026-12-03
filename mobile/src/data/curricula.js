import mathematics from '../../../curriculum.json';
import chemistry from '../../../chemistry-curriculum.json';
import physics from '../../../physics-curriculum.json';

export const subjects = [
  { id: 'math', title: 'الرياضيات', subtitle: 'رياضيات السادس العلمي', icon: '√x', curriculum: mathematics },
  { id: 'chemistry', title: 'الكيمياء', subtitle: 'كيمياء السادس العلمي', icon: '⚗', curriculum: chemistry },
  { id: 'physics', title: 'الفيزياء', subtitle: 'فيزياء السادس العلمي', icon: '⚛', curriculum: physics },
];
