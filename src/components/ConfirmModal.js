// ConfirmModal.js — a small "Are you sure?" dialog (used for Restart and Quit),
// so an accidental tap never throws away a game.

import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import GameButton from './GameButton';
import { colors, radius } from '../theme';

export default function ConfirmModal({ visible, title, message, confirmText = 'Yes', onConfirm, onCancel }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <Animated.View entering={FadeInDown.springify()} style={styles.box}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.msg}>{message}</Text>
          <View style={styles.row}>
            <GameButton title="Cancel" variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
            <GameButton title={confirmText} variant="danger" onPress={onConfirm} style={{ flex: 1 }} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 20 },
  box: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontSize: 20, fontWeight: '900' },
  msg: { color: colors.muted, marginTop: 8, marginBottom: 20, fontSize: 15 },
  row: { flexDirection: 'row', gap: 12 },
});
