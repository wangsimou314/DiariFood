import { useState, useEffect } from 'react';
import { lookupBarcode } from '../services/savedFoods';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    TextInput,
    ScrollView,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { getSavedFoods, searchFoodByText, deleteSavedFood } from '../services/savedFoods';
import { SavedFood, FoodItem, MealType } from '../types';
import { CLAUDE_API_KEY } from '../constants/config';
import { MEAL_TYPES } from '../constants/config';
import { Swipeable } from 'react-native-gesture-handler';

const C = {
    bg: '#F5F5F3',
    card: '#FFFFFF',
    text: '#2C3E50',
    textLight: '#8E9BAE',
    textMuted: '#B8C1CC',
    gold: '#C9A96E',
    goldLight: '#F5EFE6',
    border: '#EEEEEA',
    red: '#C0392B',
};

interface Props {
    visible: boolean;
    onClose: () => void;
    onAdd: (foods: FoodItem[], mealType: MealType) => void;
}

type Tab = 'saved' | 'search' | 'barcode';

export default function AddFoodModal({ visible, onClose, onAdd }: Props) {
    const [activeTab, setActiveTab] = useState<Tab>('saved');
    const [savedFoods, setSavedFoods] = useState<SavedFood[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<FoodItem[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [selectedMealType, setSelectedMealType] = useState<MealType>('lunch');
    const [selectedFoods, setSelectedFoods] = useState<FoodItem[]>([]);
    const [scanned, setScanned] = useState(false);
    const [permission, requestPermission] = useCameraPermissions();

    useEffect(() => {
        if (visible) {
            loadSavedFoods();
            setSelectedFoods([]);
            setSearchResults([]);
            setSearchQuery('');
            setScanned(false);
        }
    }, [visible]);

    const loadSavedFoods = async () => {
        const foods = await getSavedFoods();
        setSavedFoods(foods);
    };

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        setIsSearching(true);
        try {
            const results = await searchFoodByText(searchQuery, CLAUDE_API_KEY);
            setSearchResults(results);
        } catch {
            Alert.alert('Error', 'Could not find food. Please try again.');
        } finally {
            setIsSearching(false);
        }
    };

    const handleBarcodeScan = async (barcode: string) => {
        if (scanned) return;
        setScanned(true);
        setIsSearching(true);
        try {
            const result = await lookupBarcode(barcode);
            if (result) {
                setSearchResults([result]);
                setActiveTab('search');
            } else {
                Alert.alert('Not found', 'Product not in database. Try searching by name.');
                setActiveTab('search');
            }
        } catch {
            Alert.alert('Error', 'Could not look up product.');
            setActiveTab('search');
        } finally {
            setIsSearching(false);
        }
    };

    const toggleFood = (food: FoodItem | SavedFood) => {
        const foodItem: FoodItem = {
            id: food.id,
            name: food.name,
            calories: food.calories,
            protein: food.protein,
            fat: food.fat,
            carbs: food.carbs,
            fiber: food.fiber || 0,
            sugar: food.sugar || 0,
            sodium: food.sodium || 0,
            weight: food.weight,
            confidence: 0.9,
        };
        const exists = selectedFoods.find((f) => f.id === foodItem.id);
        if (exists) {
            setSelectedFoods((prev) => prev.filter((f) => f.id !== foodItem.id));
        } else {
            setSelectedFoods((prev) => [...prev, foodItem]);
        }
    };

    const handleAdd = () => {
        if (selectedFoods.length === 0) {
            Alert.alert('Please select at least one food.');
            return;
        }
        onAdd(selectedFoods, selectedMealType);
        onClose();
    };

    const handleDeleteSaved = async (id: string) => {
        await deleteSavedFood(id);
        loadSavedFoods();
    };

    const isSelected = (id: string) => selectedFoods.some((f) => f.id === id);

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
            <View style={styles.container}>

                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose}>
                        <Text style={styles.cancelBtn}>Cancel</Text>
                    </TouchableOpacity>
                    <Text style={styles.title}>ADD FOOD</Text>
                    <TouchableOpacity onPress={handleAdd}>
                        <Text style={[styles.addBtn, selectedFoods.length > 0 && styles.addBtnActive]}>
                            Add{selectedFoods.length > 0 ? ` (${selectedFoods.length})` : ''}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Meal Type */}
                <View style={styles.mealTypeRow}>
                    {(Object.keys(MEAL_TYPES) as MealType[]).map((type) => (
                        <TouchableOpacity
                            key={type}
                            style={[styles.mealTypeBtn, selectedMealType === type && styles.mealTypeBtnOn]}
                            onPress={() => setSelectedMealType(type)}
                        >
                            <Text style={[styles.mealTypeText, selectedMealType === type && styles.mealTypeTextOn]}>
                                {MEAL_TYPES[type]}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Tabs */}
                <View style={styles.tabBar}>
                    {(['saved', 'search', 'barcode'] as Tab[]).map((tab) => (
                        <TouchableOpacity
                            key={tab}
                            style={[styles.tab, activeTab === tab && styles.tabActive]}
                            onPress={() => setActiveTab(tab)}
                        >
                            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                                {tab === 'saved' ? 'FAVOURITES' : tab === 'search' ? 'SEARCH' : 'BARCODE'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Saved Foods */}
                {activeTab === 'saved' && (
                    <ScrollView style={styles.content}>
                        {savedFoods.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>No saved foods yet</Text>
                                <Text style={styles.emptySubtext}>
                                    Foods you log will appear here for quick access
                                </Text>
                            </View>
                        ) : (
                            savedFoods.map((food) => (
                                <Swipeable
                                    key={food.id}
                                    renderRightActions={() => (
                                        <TouchableOpacity
                                            style={styles.deleteAction}
                                            onPress={() => handleDeleteSaved(food.id)}
                                        >
                                            <Text style={styles.deleteActionText}>DELETE</Text>
                                        </TouchableOpacity>
                                    )}
                                >
                                    <TouchableOpacity
                                        style={[styles.foodRow, isSelected(food.id) && styles.foodRowSelected]}
                                        onPress={() => toggleFood(food)}
                                    >
                                        <View style={[styles.checkbox, isSelected(food.id) && styles.checkboxOn]}>
                                            {isSelected(food.id) && <Text style={styles.checkmark}>✓</Text>}
                                        </View>
                                        <View style={styles.foodInfo}>
                                            <Text style={styles.foodName}>{food.name}</Text>
                                            <Text style={styles.foodMeta}>
                                                {food.weight}g · P {food.protein}g · C {food.carbs}g · F {food.fat}g
                                            </Text>
                                        </View>
                                        <Text style={styles.foodCal}>{food.calories} kcal</Text>
                                    </TouchableOpacity>
                                </Swipeable>
                            ))
                        )}
                    </ScrollView>
                )}

                {/* Search */}
                {activeTab === 'search' && (
                    <View style={styles.content}>
                        <View style={styles.searchRow}>
                            <TextInput
                                style={styles.searchInput}
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                placeholder="Search food (e.g. 'boiled egg', 'banana')"
                                placeholderTextColor={C.textMuted}
                                returnKeyType="search"
                                onSubmitEditing={handleSearch}
                            />
                            <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
                                <Text style={styles.searchBtnText}>GO</Text>
                            </TouchableOpacity>
                        </View>

                        {isSearching ? (
                            <View style={styles.loadingRow}>
                                <ActivityIndicator size="small" color={C.gold} />
                                <Text style={styles.loadingText}>Looking up nutrition...</Text>
                            </View>
                        ) : (
                            <ScrollView>
                                {searchResults.map((food) => (
                                    <TouchableOpacity
                                        key={food.id}
                                        style={[styles.foodRow, isSelected(food.id) && styles.foodRowSelected]}
                                        onPress={() => toggleFood(food)}
                                    >
                                        <View style={[styles.checkbox, isSelected(food.id) && styles.checkboxOn]}>
                                            {isSelected(food.id) && <Text style={styles.checkmark}>✓</Text>}
                                        </View>
                                        <View style={styles.foodInfo}>
                                            <Text style={styles.foodName}>{food.name}</Text>
                                            <Text style={styles.foodMeta}>
                                                {food.weight}g · P {food.protein}g · C {food.carbs}g · F {food.fat}g
                                            </Text>
                                        </View>
                                        <Text style={styles.foodCal}>{food.calories} kcal</Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        )}
                    </View>
                )}

                {/* Barcode */}
                {activeTab === 'barcode' && (
                    <View style={styles.barcodeContainer}>
                        {!permission?.granted ? (
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>Camera permission needed</Text>
                                <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
                                    <Text style={styles.permissionBtnText}>ALLOW CAMERA</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <View style={styles.cameraContainer}>
                                <CameraView
                                    style={styles.camera}
                                    facing="back"
                                    onBarcodeScanned={({ data }) => handleBarcodeScan(data)}
                                    barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
                                />
                                <View style={styles.scanOverlay}>
                                    <View style={styles.scanFrame} />
                                    <Text style={styles.scanHint}>Point at a barcode to scan</Text>
                                </View>
                                {isSearching && (
                                    <View style={styles.scanLoading}>
                                        <ActivityIndicator size="large" color={C.gold} />
                                        <Text style={styles.loadingText}>Looking up product...</Text>
                                    </View>
                                )}
                                {scanned && !isSearching && (
                                    <TouchableOpacity
                                        style={styles.rescanBtn}
                                        onPress={() => setScanned(false)}
                                    >
                                        <Text style={styles.rescanBtnText}>SCAN AGAIN</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}
                    </View>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingTop: 60,
        backgroundColor: C.card,
        borderBottomWidth: 1,
        borderBottomColor: C.border,
    },
    title: { fontSize: 12, letterSpacing: 2, color: C.text, fontWeight: '600' },
    cancelBtn: { fontSize: 14, color: C.textLight },
    addBtn: { fontSize: 14, color: C.textMuted, fontWeight: '600' },
    addBtnActive: { color: C.gold },

    mealTypeRow: {
        flexDirection: 'row',
        gap: 8,
        padding: 12,
        backgroundColor: C.card,
        borderBottomWidth: 1,
        borderBottomColor: C.border,
    },
    mealTypeBtn: {
        flex: 1,
        padding: 8,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: C.border,
        alignItems: 'center',
    },
    mealTypeBtnOn: { backgroundColor: C.gold, borderColor: C.gold },
    mealTypeText: { fontSize: 11, color: C.textLight },
    mealTypeTextOn: { color: '#fff', fontWeight: '600' },

    tabBar: {
        flexDirection: 'row',
        backgroundColor: C.card,
        borderBottomWidth: 1,
        borderBottomColor: C.border,
    },
    tab: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    tabActive: { borderBottomColor: C.gold },
    tabText: { fontSize: 10, letterSpacing: 2, color: C.textMuted, fontWeight: '600' },
    tabTextActive: { color: C.gold },

    content: { flex: 1 },

    emptyState: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32 },
    emptyText: { fontSize: 15, color: C.textLight, marginBottom: 8 },
    emptySubtext: { fontSize: 13, color: C.textMuted, textAlign: 'center', lineHeight: 20 },

    foodRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: C.card,
        borderBottomWidth: 1,
        borderBottomColor: C.border,
        gap: 12,
    },
    foodRowSelected: { backgroundColor: C.goldLight },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 4,
        borderWidth: 1.5,
        borderColor: C.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkboxOn: { backgroundColor: C.gold, borderColor: C.gold },
    checkmark: { color: '#fff', fontSize: 12, fontWeight: '700' },
    foodInfo: { flex: 1 },
    foodName: { fontSize: 14, color: C.text, marginBottom: 3 },
    foodMeta: { fontSize: 11, color: C.textMuted },
    foodCal: { fontSize: 14, color: C.gold, fontWeight: '500' },

    deleteAction: {
        backgroundColor: C.red,
        justifyContent: 'center',
        alignItems: 'center',
        width: 80,
    },
    deleteActionText: { color: '#fff', fontSize: 11, fontWeight: '600', letterSpacing: 1 },

    searchRow: {
        flexDirection: 'row',
        gap: 10,
        padding: 16,
        backgroundColor: C.card,
        borderBottomWidth: 1,
        borderBottomColor: C.border,
    },
    searchInput: {
        flex: 1,
        borderBottomWidth: 1,
        borderBottomColor: C.border,
        paddingVertical: 10,
        fontSize: 15,
        color: C.text,
    },
    searchBtn: {
        backgroundColor: C.text,
        borderRadius: 6,
        paddingHorizontal: 16,
        paddingVertical: 10,
        justifyContent: 'center',
    },
    searchBtnText: { color: '#fff', fontSize: 11, letterSpacing: 1.5, fontWeight: '600' },

    loadingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: 40,
    },
    loadingText: { color: C.textLight, fontSize: 14 },

    barcodeContainer: { flex: 1 },
    cameraContainer: { flex: 1, position: 'relative' },
    camera: { flex: 1 },
    scanOverlay: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },
    scanFrame: {
        width: 240,
        height: 160,
        borderWidth: 2,
        borderColor: C.gold,
        borderRadius: 12,
        marginBottom: 20,
    },
    scanHint: {
        color: '#fff',
        fontSize: 13,
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    scanLoading: {
        position: 'absolute',
        bottom: 60,
        left: 0,
        right: 0,
        alignItems: 'center',
        gap: 12,
    },
    rescanBtn: {
        position: 'absolute',
        bottom: 60,
        left: 40,
        right: 40,
        backgroundColor: C.text,
        borderRadius: 8,
        padding: 16,
        alignItems: 'center',
    },
    rescanBtnText: { color: '#fff', fontSize: 12, letterSpacing: 2, fontWeight: '600' },

    permissionBtn: {
        marginTop: 16,
        backgroundColor: C.text,
        borderRadius: 8,
        padding: 14,
        paddingHorizontal: 24,
    },
    permissionBtnText: { color: '#fff', fontSize: 11, letterSpacing: 2, fontWeight: '600' },
});