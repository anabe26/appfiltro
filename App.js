import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, TouchableOpacity, View, Image, ScrollView, Dimensions, ActivityIndicator, Alert } from 'react-native';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Tela inicial
function HomeScreen({ navigation }) {
  return (
    <View style={styles.homeContainer}>
      <View style={styles.homeContent}>
        <Text style={styles.homeTitle}>EDITE</Text>
        <Text style={styles.homeTitle}>SUAS</Text>
        <Text style={styles.homeTitle}>FOTOS</Text>
        <Text style={styles.homeSubtitle}>com um toque</Text>
        
        <TouchableOpacity 
          style={styles.startButton}
          onPress={() => navigation.navigate('Feed')}
        >
          <Text style={styles.startButtonText}>Começar</Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" style={styles.arrowIcon} />
        </TouchableOpacity>
      </View>
      <StatusBar style="light" />
    </View>
  );
}

// Tela Feed
function FeedScreen({ navigation, route }) {
  const [feedPhotos, setFeedPhotos] = useState([]);

  React.useEffect(() => {
    loadSavedPhotos();
  }, []);

  React.useEffect(() => {
    if (route.params?.newPhoto) {
      setFeedPhotos([route.params.newPhoto, ...feedPhotos]);
      savePhotoToStorage(route.params.newPhoto);
    }
  }, [route.params?.newPhoto]);

  const loadSavedPhotos = async () => {
    try {
      const savedPhotos = await AsyncStorage.getItem('@photo_editor_photos');
      if (savedPhotos) {
        const photosArray = JSON.parse(savedPhotos);
        const sortedPhotos = photosArray
          .sort((a, b) => b.timestamp - a.timestamp)
          .map(item => item.uri);
        setFeedPhotos(sortedPhotos);
      }
    } catch (error) {
      console.error('Erro ao carregar fotos salvas:', error);
    }
  };

  const savePhotoToStorage = async (photoUri) => {
    try {
      const existingPhotos = await AsyncStorage.getItem('@photo_editor_photos');
      const photos = existingPhotos ? JSON.parse(existingPhotos) : [];
      photos.push({ uri: photoUri, timestamp: Date.now() });
      await AsyncStorage.setItem('@photo_editor_photos', JSON.stringify(photos));
    } catch (error) {
      console.error('Erro ao salvar foto:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header com botão de câmera no canto direito */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Se inspire e transforme</Text>
        <TouchableOpacity 
          onPress={() => navigation.navigate('Editor')}
          style={styles.headerCameraButton}
        >
          <Ionicons name="camera" size={28} color="#fff" />
        </TouchableOpacity>
      </View>
      
      <ScrollView 
        style={styles.feed}
        contentContainerStyle={styles.feedContent}
        showsVerticalScrollIndicator={true}
      >
        {feedPhotos.length > 0 ? (
          feedPhotos.map((photo, index) => (
            <View key={index} style={styles.feedItem}>
              <Image source={{ uri: photo }} style={styles.feedImage} />
            </View>
          ))
        ) : (
          <>
            <View style={styles.placeholderItem}>
              <Text style={styles.placeholderText}>Fotos enviadas na API, após editadas</Text>
              <Text style={styles.placeholderText}>e publicadas</Text>
            </View>
            <View style={styles.placeholderItem}>
              <Text style={styles.placeholderText}>Fotos enviadas na API, após editadas</Text>
              <Text style={styles.placeholderText}>e publicadas</Text>
            </View>
          </>
        )}
        <View style={{ height: 80 }} />
      </ScrollView>
    </View>
  );
}

// Tela Editor
function EditorScreen({ navigation, route }) {
  const [photo, setPhoto] = useState(null);
  const [processedPhoto, setProcessedPhoto] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const API_URL = 'https://api-mural.onrender.com/api/editar-imagem';

  const filters = [
    { name: 'GHIBLI', description: 'Transforme sua foto em uma ilustração estilo Studio Ghibli' },
    { name: 'PIXEL ART', description: 'Converta sua imagem em arte pixelada retro' },
    { name: 'BOBBIE GOODS', description: 'Aplique um estilo artístico único e colorido' },
    { name: 'CYBER PUNK', description: 'Dê um visual futurista e cyberpunk à sua foto' },
    { name: 'PISTACHE', description: 'Aplique tons verdes suaves como pistache' },
    { name: 'VINTAGE', description: 'Adicione um efeito retro e envelhecido à foto' },
    { name: 'PRETO E BRANCO', description: 'Converta sua foto para preto e branco' }
  ];

  async function openAlbum() {
    const options = { mediaType: "photo", quality: 1, selectionLimit: 1 };
    launchImageLibrary(options, (response) => {
      if (response.didCancel) return;
      if (response.error) { Alert.alert('Erro', 'Não foi possível abrir o álbum'); return; }
      setPhoto(response.assets[0].uri);
      setProcessedPhoto(null);
      setSelectedFilter(null);
    });
  }

  async function openCamera() {
    const options = { mediaType: "photo", quality: 1, saveToPhotos: true };
    launchCamera(options, (response) => {
      if (response.didCancel) return;
      if (response.error) { Alert.alert('Erro', 'Não foi possível abrir a câmera'); return; }
      setPhoto(response.assets[0].uri);
      setProcessedPhoto(null);
      setSelectedFilter(null);
    });
  }

  async function applyFilter(filter) {
    if (!photo) { Alert.alert('Atenção', 'Selecione uma foto primeiro'); return; }

    setLoading(true);
    setSelectedFilter(filter);

    try {
      const formData = new FormData();
      const photoResponse = await fetch(photo);
      const blob = await photoResponse.blob();
      formData.append('imagem', blob, 'foto.jpg');
      formData.append('tema', filter.name.toLowerCase());

      const response = await fetch(API_URL, { method: 'POST', body: formData });
      if (!response.ok) throw new Error('Erro na API');
      const data = await response.json();

      if (data.novaImagemUrl) {
        setProcessedPhoto(data.novaImagemUrl);
        Alert.alert('Sucesso', `Filtro ${filter.name} aplicado!`);
      } else {
        throw new Error('URL da imagem processada não encontrada');
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível processar a imagem.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function publishPhoto() {
    if (!processedPhoto) { Alert.alert('Atenção', 'Processe a imagem primeiro'); return; }
    try {
      const existingPhotos = await AsyncStorage.getItem('@photo_editor_photos');
      const photos = existingPhotos ? JSON.parse(existingPhotos) : [];
      photos.push({ uri: processedPhoto, timestamp: Date.now() });
      await AsyncStorage.setItem('@photo_editor_photos', JSON.stringify(photos));
      navigation.navigate('Feed', { newPhoto: processedPhoto });
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar a foto.');
      console.error(error);
    }
  }

  function handleReset() {
    setPhoto(null);
    setProcessedPhoto(null);
    setSelectedFilter(null);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Fotos após aplicação do filtro</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.instructionText}>Após enviada, sua foto irá aparecer</Text>
        
        <View style={styles.photoContainer}>
          {processedPhoto ? (
            <Image source={{ uri: processedPhoto }} style={styles.previewImage} />
          ) : photo ? (
            <Image source={{ uri: photo }} style={styles.previewImage} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Text style={styles.placeholderText}>Selecione uma foto</Text>
            </View>
          )}
          {loading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={styles.loadingText}>Aplicando filtro {selectedFilter?.name}...</Text>
            </View>
          )}
        </View>

        <TouchableOpacity 
          style={[styles.publishButton, !processedPhoto && styles.publishButtonDisabled]} 
          onPress={publishPhoto}
          disabled={!processedPhoto}
        >
          <Text style={styles.publishButtonText}>PUBLICAR</Text>
        </TouchableOpacity>

        <View style={styles.filterSection}>
          <Text style={styles.sectionTitle}>Selecione o filtro</Text>
          {selectedFilter && (
            <View style={styles.filterDescriptionContainer}>
              <Text style={styles.filterDescriptionText}>{selectedFilter.description}</Text>
            </View>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
            {filters.map(filter => (
              <TouchableOpacity 
                key={filter.name}
                style={[styles.filterButton, selectedFilter?.name === filter.name && styles.selectedFilter]}
                onPress={() => applyFilter(filter)}
                disabled={loading || !photo}
              >
                <Text style={[styles.filterText, selectedFilter?.name === filter.name && styles.selectedFilterText]}>
                  {filter.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity style={[styles.actionButton, loading && styles.buttonDisabled]} onPress={openAlbum} disabled={loading}>
            <Ionicons name="images" size={24} color="#fff" />
            <Text style={styles.actionButtonText}>Galeria</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, loading && styles.buttonDisabled]} onPress={openCamera} disabled={loading}>
            <Ionicons name="camera" size={24} color="#fff" />
            <Text style={styles.actionButtonText}>Câmera</Text>
          </TouchableOpacity>
          {(photo || processedPhoto) && (
            <TouchableOpacity style={[styles.actionButton, loading && styles.buttonDisabled]} onPress={handleReset} disabled={loading}>
              <Ionicons name="refresh" size={24} color="#fff" />
              <Text style={styles.actionButtonText}>Resetar</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

// Navegação
const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Feed" component={FeedScreen} />
        <Stack.Screen name="Editor" component={EditorScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// Dimensões
const { width, height } = Dimensions.get('window');

// Estilos
const styles = StyleSheet.create({
  homeContainer: { flex:1, backgroundColor:'#000', justifyContent:'center', alignItems:'center' },
  homeContent: { alignItems:'center' },
  homeTitle: { color:'#fff', fontSize:36, fontWeight:'bold', letterSpacing:2 },
  homeSubtitle: { color:'#fff', fontSize:18, marginTop:10, marginBottom:40, fontStyle:'italic' },
  startButton: { backgroundColor:'#4A4A4A', paddingVertical:15, paddingHorizontal:30, borderRadius:30, flexDirection:'row', alignItems:'center' },
  startButtonText: { color:'#fff', fontSize:18, fontWeight:'bold', marginRight:10 },
  arrowIcon: { marginLeft:5 },

  container: { flex:1, backgroundColor:'#000' },
  header: { flexDirection:'row', justifyContent:'center', alignItems:'center', padding:20, paddingTop:50, borderBottomWidth:1, borderBottomColor:'#333' },
  headerTitle: { fontSize:18, fontWeight:'bold', textAlign:'center', color:'#fff' },
  headerCameraButton: { position:'absolute', right:20, top:50 },

  feed: { flex:1 },
  feedContent: { padding:10, paddingBottom:20 },
  feedItem: { marginBottom:20, borderRadius:10, overflow:'hidden', backgroundColor:'#1a1a1a', height:200 },
  feedImage: { width:'100%', height:'100%' },
  placeholderItem: { marginBottom:20, padding:30, borderRadius:10, backgroundColor:'#1a1a1a', alignItems:'center', justifyContent:'center', height:200 },
  placeholderText: { color:'#888', textAlign:'center', marginBottom:5 },

  scrollView: { flex:1 },
  scrollContent: { padding:20, paddingBottom:40 },
  instructionText: { textAlign:'center', marginBottom:20, color:'#aaa' },

  photoContainer: { height:250, marginBottom:20, justifyContent:'center', alignItems:'center', position:'relative' },
  previewImage: { width:'100%', height:'100%', borderRadius:10 },
  photoPlaceholder: { width:'100%', height:'100%', backgroundColor:'#1a1a1a', borderRadius:10, justifyContent:'center', alignItems:'center' },

  loadingOverlay: { position:'absolute', top:0, left:0, right:0, bottom:0, backgroundColor:'rgba(0,0,0,0.7)', borderRadius:10, justifyContent:'center', alignItems:'center' },
  loadingText: { color:'#fff', marginTop:10, textAlign:'center' },

  filterSection: { marginBottom:20 },
  sectionTitle: { fontSize:16, fontWeight:'bold', marginBottom:15, color:'#fff', textAlign:'center' },
  filterDescriptionContainer: { backgroundColor:'#1a1a1a', padding:15, borderRadius:10, marginBottom:15 },
  filterDescriptionText: { color:'#fff', textAlign:'center', fontStyle:'italic' },
  filtersContainer: { paddingBottom:10 },
  filterButton: { paddingVertical:10, paddingHorizontal:15, borderRadius:20, backgroundColor:'#1a1a1a', marginRight:10, minWidth:100, alignItems:'center' },
  selectedFilter: { backgroundColor:'#fff' },
  filterText: { color:'#fff', fontWeight:'500', textAlign:'center' },
  selectedFilterText: { color:'#000' },

  buttonDisabled: { opacity:0.5 },
  actionButtons: { flexDirection:'row', justifyContent:'space-around', marginBottom:30, flexWrap:'wrap' },
  actionButton: { alignItems:'center', padding:15, backgroundColor:'#1a1a1a', borderRadius:10, width:'30%', marginBottom:10 },
  actionButtonText: { marginTop:5, fontWeight:'500', color:'#fff', textAlign:'center', fontSize:12 },

  publishButton: { backgroundColor:'#fff', padding:15, borderRadius:10, alignItems:'center', marginBottom:25 },
  publishButtonDisabled: { backgroundColor:'#666' },
  publishButtonText: { color:'#000', fontWeight:'bold', fontSize:16 },
});
